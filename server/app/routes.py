"""
HTTP routes for the API.
/api/restrooms/nearest returns the closest MongoDB restroom,
/api/restrooms/nearby returns nearby map pins prioritized by preferences and scores,
POST /api/restrooms saves a user-submitted restroom in MongoDB,
POST /api/restrooms/amend updates an existing restroom in MongoDB, and
POST /api/restrooms/<restroom_id>/ratings saves one cleanliness vote.
POST /api/restrooms/<restroom_id>/report saves restroom condition reports.
/api/health confirms that the backend is running.
This file defines the API URLs that the frontend can call.
"""
import ipaddress

from flask import Blueprint, current_app, jsonify, request
from .limiter import limiter

from .mongodb import (
    MongoDatabaseError,
    RestroomAlreadyExistsError,
    RestroomDoesntExistError,
    add_cleanliness_rating,
    add_restroom_report,
    create_restroom,
    edit_restroom,
    find_nearby_restrooms,
    find_nearest_restroom,
)
from .preferences import (
    filter_restrooms,
    preference_amenities,
    prioritize_restrooms,
)
from .scores import prioritize_by_cleanliness_score


api = Blueprint("api", __name__)

# these are the amenity fields stored directly on a restroom. cleanliness is
# handled separately because it is saved as an individual community rating.
boolean_amenities = frozenset(
    {
        "paymentRequired",
        "accessible",
        "unisex",
        "singleOccupancy",
        "menstrualProductsAvailable",
        "babyChangingStation",
    }
)


def get_number_argument(name, minimum, maximum, default=None):
    # read and validate one numeric query parameter.
    # returning an error message instead of raising an exception lets each API
    # response explain exactly what the frontend sent incorrectly.
    raw_value = request.args.get(name)
    if raw_value is None:
        if default is not None:
            return default, None
        return None, f"Missing required query parameter: {name}."

    try:
        value = float(raw_value)
    except ValueError:
        return None, f"Query parameter '{name}' must be a number."

    if not minimum <= value <= maximum:
        return None, f"Query parameter '{name}' must be between {minimum} and {maximum}."

    return value, None


def get_search_arguments():
    # read the coordinate and radius parameters shared by restroom searches.
    latitude, error = get_number_argument("latitude", -90, 90)
    if error:
        return None, error

    longitude, error = get_number_argument("longitude", -180, 180)
    if error:
        return None, error

    # a bounded radius avoids accidentally sending an expensive world-scale query.
    radius_meters, error = get_number_argument(
        "radius_meters", 100, 5_000, default=1_000
    )
    if error:
        return None, error

    return (latitude, longitude, radius_meters), None


def get_nearby_preferences():
    # read optional boolean preferences from a nearby-restrooms URL.
    # for example, `accessible=true` asks for accessible restrooms first.
    search_parameter_names = {"latitude", "longitude", "radius_meters"}
    preferences = {}

    for parameter_name in request.args:
        # coordinates and the search radius are handled separately above.
        if parameter_name in search_parameter_names:
            continue

        # treating unexpected parameters as an error helps catch frontend typos.
        if parameter_name not in preference_amenities:
            return None, f"Unknown preference query parameter: '{parameter_name}'."

        values = request.args.getlist(parameter_name)
        if len(values) != 1:
            return None, f"Query parameter '{parameter_name}' must be provided once."

        value = values[0].strip().lower()
        if value == "true":
            preferences[parameter_name] = True
        elif value == "false":
            preferences[parameter_name] = False
        else:
            return None, f"Query parameter '{parameter_name}' must be true or false."

    return preferences, None


def search_metadata(latitude, longitude, radius_meters):
    # return the common response data that describes one restroom search.
    return {
        "latitude": latitude,
        "longitude": longitude,
        "radiusMeters": radius_meters,
    }


def search_cache_key(route_name, latitude, longitude, radius_meters, preferences=None):
    # create one stable key for a search result. sorting preference items means
    # URLs with the same preferences in a different order use the same cache key.
    preference_items = tuple(sorted((preferences or {}).items()))
    return (
        route_name,
        latitude,
        longitude,
        radius_meters,
        preference_items,
    )


def get_search_cache():
    # return the cache stored in this app's configuration.
    return current_app.config["RESTROOM_SEARCH_CACHE"]


def clear_search_cache():
    # any successful restroom change can affect map pins, scores, or details.
    # clear saved searches so the next request receives current database data.
    get_search_cache().clear()


def get_json_number(data, name, minimum, maximum):
    # read and validate a number from a JSON request body.
    value = data.get(name)
    # bool is a Python number type, but it is not a valid coordinate value.
    if isinstance(value, bool) or not isinstance(value, (int, float)):
        return None, f"JSON field '{name}' must be a number."

    value = float(value)
    if not minimum <= value <= maximum:
        return None, f"JSON field '{name}' must be between {minimum} and {maximum}."

    return value, None


def get_optional_text(data, name, maximum_length):
    # read an optional short text field from a JSON request body.
    # this accepts plain text only and keeps stored location details concise.
    value = data.get(name)
    if value is None:
        return None, None

    if not isinstance(value, str) or not value.strip():
        return None, f"JSON field '{name}' must be a non-empty string when provided."

    value = value.strip()
    if len(value) > maximum_length:
        return None, (
            f"JSON field '{name}' must be {maximum_length} characters or fewer."
        )

    return value, None


def get_required_text(data, name, maximum_length=None):
    # read required user-entered text such as a restroom name or restroom ID.
    value = data.get(name)
    if not isinstance(value, str) or not value.strip():
        return None, f"JSON field '{name}' must be a non-empty string."

    value = value.strip()
    if maximum_length is not None and len(value) > maximum_length:
        return None, f"JSON field '{name}' must be {maximum_length} characters or fewer."

    return value, None


def get_cleanliness_rating(data):
    # validate the agreed three-button cleanliness scale used by the frontend.
    # bool must be rejected explicitly because Python treats true and false as
    # integers, but neither represents a real user cleanliness vote.
    cleanliness = data.get("cleanliness")
    if isinstance(cleanliness, bool) or not isinstance(cleanliness, int):
        return None, "JSON field 'cleanliness' must be a whole number from 1 to 3."

    if not 1 <= cleanliness <= 3:
        return None, "JSON field 'cleanliness' must be a whole number from 1 to 3."

    return cleanliness, None


def get_restroom_amenities(data, accepts_cleanliness):
    # validate shared restroom amenities for both new-restroom and amend requests.
    # new restrooms may include a first cleanliness vote, while amendments cannot
    # replace the community average through the amenities object.
    amenities = data.get("amenities", {})
    if not isinstance(amenities, dict):
        return None, None, "JSON field 'amenities' must be an object when provided."

    if "cleanliness" in amenities and not accepts_cleanliness:
        return None, None, (
            "Amenity 'cleanliness' must be submitted to the restroom rating endpoint."
        )

    allowed_amenities = boolean_amenities
    if accepts_cleanliness:
        allowed_amenities = boolean_amenities | {"cleanliness"}

    unknown_amenities = set(amenities) - allowed_amenities
    if unknown_amenities:
        unknown_name = sorted(unknown_amenities)[0]
        return None, None, f"Unknown amenity field: '{unknown_name}'."

    cleanliness_rating = None
    validated_amenities = {}
    for amenity_name, value in amenities.items():
        if amenity_name == "cleanliness":
            cleanliness_rating, error = get_cleanliness_rating(
                {"cleanliness": value}
            )
            if error:
                return None, None, error
        elif not isinstance(value, bool):
            return None, None, f"Amenity '{amenity_name}' must be true or false."
        else:
            validated_amenities[amenity_name] = value

    return validated_amenities, cleanliness_rating, None


def get_new_restroom_data():
    # validate the JSON body accepted by POST /api/restrooms.
    # The frontend submits user-entered data without an ID or distance.
    # The backend generates the ID, and distance is calculated during a location search.
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return None, "Request body must be a JSON object."

    name, error = get_required_text(data, "name", maximum_length=120)
    if error:
        return None, error

    latitude, error = get_json_number(data, "latitude", -90, 90)
    if error:
        return None, error

    longitude, error = get_json_number(data, "longitude", -180, 180)
    if error:
        return None, error

    # floors can use labels such as "B1", "1", or "Roof".
    floor, error = get_optional_text(data, "floor", 5)
    if error:
        return None, error

    # directions help locate a restroom inside a large building.
    directions, error = get_optional_text(data, "directions", 300)
    if error:
        return None, error

    address = data.get("address")
    if address is not None:
        if not isinstance(address, str) or not address.strip():
            return None, (
                "JSON field 'address' must be a non-empty string when provided."
            )
        address = address.strip()
        if len(address) > 200:
            return None, "JSON field 'address' must be 200 characters or fewer."

    validated_amenities, cleanliness_rating, error = get_restroom_amenities(
        data,
        accepts_cleanliness=True,
    )
    if error:
        return None, error

    return {
        "name": name,
        "latitude": latitude,
        "longitude": longitude,
        "address": address,
        "amenities": validated_amenities,
        "cleanliness_rating": cleanliness_rating,
        "floor": floor,
        "directions": directions,
    }, None


def get_amended_restroom_data():
    # validate the JSON body accepted by POST /api/restrooms/amend.
    # the frontend submits a restroomId and its updated name and amenities.
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return None, "Request body must be a JSON object."

    name, error = get_required_text(data, "name", maximum_length=120)
    if error:
        return None, error

    restroom_id, error = get_required_text(data, "restroomId")
    if error:
        return None, error

    floor, error = get_optional_text(data, "floor", 5)
    if error:
        return None, error

    directions, error = get_optional_text(data, "directions", 300)
    if error:
        return None, error

    address = data.get("address")
    if address is not None:
        if not isinstance(address, str) or not address.strip():
            return None, (
                "JSON field 'address' must be a non-empty string when provided."
            )
        address = address.strip()
        if len(address) > 200:
            return None, "JSON field 'address' must be 200 characters or fewer."

    validated_amenities, _, error = get_restroom_amenities(
        data,
        accepts_cleanliness=False,
    )
    if error:
        return None, error

    return {
        "restroomId": restroom_id,
        "name": name,
        "amenities": validated_amenities,
        "address": address,
        "floor": floor,
        "directions": directions,
    }, None


def get_report_data():
    # validate the JSON body accepted by POST /api/restrooms/report.
    # the frontend submits a restroom ID and a list of reports (using boolean).
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return None, "Request body must be a JSON object."

    # frontend must submit ALL reports, we weigh how many times it's been reported
    # normally vs. how many times it's been reported as bad.
    reports = data.get("reports")
    if not isinstance(reports, dict):
        return None, "JSON field 'reports' must be a dict."

    allowed_reports = {"broken", "busy", "nonexistent"}

    if not reports:
        return None, (
            "JSON field 'reports' must contain any of keys \"broken\", \"busy\", "
            "and \"nonexistent\"."
        )

    if len(reports) > 3 or set(reports) - allowed_reports:
        return None, (
            "JSON field 'reports' must contain only entries \"broken\", "
            "\"busy\", and \"nonexistent\"."
        )

    for report_name, value in reports.items():
        if not isinstance(value, bool):
            return None, f"reports '{report_name}' must be true or false."

    return reports, None

def get_remote_addr():
    return request.remote_addr

def get_ip_key():
    #FYI: this is a claude snippet.
    # I don't wanna hinge our network stability on code that's easy to work around and this includes some error handling
    # that I wouldn't have done normally
    raw = get_remote_addr() or "unknown"
    try:
        ip = ipaddress.ip_address(raw)
    except ValueError:
        return raw

    if ip.version == 6:
        # Treat ::ffff:1.2.3.4 as the IPv4 address it wraps
        if ip.ipv4_mapped:
            return str(ip.ipv4_mapped)
        # Bucket by network prefix (default /64)
        net = ipaddress.ip_network(f"{ip}/64", strict=False)
        return str(net)

    return str(ip)

def get_ip_restroom_key(restroom_id):
    return f"{restroom_id}{get_ip_key()}"


@api.get("/health")
def health_check():
    # quick way to confirm that the Flask server is running.
    return jsonify({"status": "ok"})


@api.get("/restrooms/nearest")
def nearest_restroom():
    # return the closest MongoDB restroom to the supplied coordinates.
    # example: /api/restrooms/nearest?latitude=36.9749&longitude=-122.0308
    # radius_meters is optional and defaults to 1,000 meters.
    search_arguments, error = get_search_arguments()
    if error:
        return jsonify({"error": error}), 400

    latitude, longitude, radius_meters = search_arguments
    cache_key = search_cache_key("nearest", latitude, longitude, radius_meters)
    cached_response = get_search_cache().get(cache_key)
    if cached_response is not None:
        return jsonify(cached_response)

    try:
        restroom = find_nearest_restroom(
            latitude=latitude,
            longitude=longitude,
            radius_meters=radius_meters,
        )
    except MongoDatabaseError:
        # a temporary database failure must not be saved as a cache result.
        return jsonify({"error": "Restroom database is temporarily unavailable."}), 503

    response_data = {
        "search": search_metadata(latitude, longitude, radius_meters),
        "restroom": restroom,
    }
    # only successful search data reaches this point, so it is safe to cache.
    get_search_cache().store(cache_key, response_data)
    return jsonify(response_data)


@api.get("/restrooms/nearby")
def nearby_restrooms():
    # return all nearby restroom pins in the agreed frontend JSON structure.
    # example: /api/restrooms/nearby?latitude=36.9749&longitude=-122.0308
    # optional amenity preferences remove known conflicts and rank the remaining
    # restrooms. the optional radius_meters parameter defaults to 1,000 meters.
    search_arguments, error = get_search_arguments()
    if error:
        return jsonify({"error": error}), 400

    latitude, longitude, radius_meters = search_arguments
    preferences, error = get_nearby_preferences()
    if error:
        return jsonify({"error": error}), 400

    cache_key = search_cache_key(
        "nearby",
        latitude,
        longitude,
        radius_meters,
        preferences,
    )
    cached_response = get_search_cache().get(cache_key)
    if cached_response is not None:
        return jsonify(cached_response)

    try:
        restrooms = find_nearby_restrooms(
            latitude=latitude,
            longitude=longitude,
            radius_meters=radius_meters,
        )
    except MongoDatabaseError:
        # a temporary database failure must not be saved as a cache result.
        return jsonify({"error": "Restroom database is temporarily unavailable."}), 503

    # first remove restrooms known not to meet a selected preference. score
    # ordering then ranks better-rated restrooms within each preference group.
    restrooms = filter_restrooms(restrooms, preferences)
    restrooms = prioritize_by_cleanliness_score(restrooms)

    # preference ranking runs last so confirmed user preferences stay easiest
    # to find. when preferences are equal or absent, it preserves the
    # cleanliness ordering created above.
    restrooms = prioritize_restrooms(restrooms, preferences)

    response_data = {
        "search": search_metadata(latitude, longitude, radius_meters),
        # an empty list when the selected area has no mapped restrooms.
        "restrooms": restrooms,
    }
    # validation and the database search both succeeded, so save this complete
    # frontend response in the cache for another matching nearby request.
    get_search_cache().store(cache_key, response_data)
    return jsonify(response_data)


@api.post("/restrooms")
@limiter.limit("10/hour",key_func=get_ip_key)
def add_restroom():
    # save a user-submitted restroom in MongoDB.
    # The request body uses the shared Restroom fields except restroomId and
    # distanceMeters, because the server creates the ID and no search occurred.
    restroom_data, error = get_new_restroom_data()
    if error:
        return jsonify({"error": error}), 400

    try:
        restroom = create_restroom(**restroom_data)
    except RestroomAlreadyExistsError as error:
        return jsonify({"error": str(error)}), 409
    except MongoDatabaseError:
        return jsonify({"error": "Restroom database is temporarily unavailable."}), 503

    clear_search_cache()
    return jsonify({"restroom": restroom}), 201


@api.post("/restrooms/<restroom_id>/report")
@limiter.limit("3/hour",key_func=lambda: get_ip_restroom_key(request.view_args["restroom_id"]))
def report_restroom(restroom_id):
    # update an existing restroom's name and optional amenity information.
    reports, error = get_report_data()

    if error:
        return jsonify({"error": error}), 400

    try:
        restroom = add_restroom_report(restroom_id, reports)
    except RestroomDoesntExistError as error:
        return jsonify({"error": str(error)}), 409
    except MongoDatabaseError:
        return jsonify({"error": "Restroom database is temporarily unavailable."}), 503

    clear_search_cache()
    if restroom is None:
        return jsonify({"restroom": {"restroomId": restroom_id}}), 200

    return jsonify({"restroom": restroom}), 201


@api.post("/restrooms/amend")
@limiter.limit("5/hour",key_func=lambda: get_ip_restroom_key(request.get_json(silent=True).get("restroomId", "")))
def amend_restroom():
    # update an existing restroom's name and optional amenity information.
    restroom_data, error = get_amended_restroom_data()

    if error:
        return jsonify({"error": error}), 400

    try:
        restroom = edit_restroom(**restroom_data)
    except RestroomDoesntExistError as error:
        return jsonify({"error": str(error)}), 409
    except MongoDatabaseError:
        return jsonify({"error": "Restroom database is temporarily unavailable."}), 503

    clear_search_cache()
    return jsonify({"restroom": restroom}), 200


@api.post("/restrooms/<restroom_id>/ratings")
@limiter.limit("5/hour",key_func=lambda: get_ip_restroom_key(request.view_args["restroom_id"]))
def rate_restroom(restroom_id):
    # add one anonymous cleanliness vote to a known restroom.
    # a rating is intentionally separate from amend because it contributes to a
    # rolling community average instead of replacing shared restroom details.
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return jsonify({"error": "Request body must be a JSON object."}), 400

    cleanliness, error = get_cleanliness_rating(data)
    if error:
        return jsonify({"error": error}), 400

    try:
        restroom, rating_count = add_cleanliness_rating(restroom_id, cleanliness)
    except RestroomDoesntExistError as error:
        return jsonify({"error": str(error)}), 409
    except MongoDatabaseError:
        return jsonify({"error": "Restroom database is temporarily unavailable."}), 503

    clear_search_cache()
    return jsonify({"restroom": restroom, "ratingCount": rating_count}), 201
