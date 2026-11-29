"""
Imports the sample OpenStreetMap restroom GeoJSON data into the local MongoDB
restrooms collection used during development.
"""
import os

import geojson
from geopy import Nominatim
from pymongo import MongoClient

from app.mongodb import build_restroom_document


#FYI: this is a claude snippet because reading the docs takes a while and we are LATE
def short_address(loc, include_postcode=True):
    if loc is None:
        return None

    a = loc.raw.get("address", {})

    locality = (a.get("city") or a.get("town") or a.get("village") or a.get("hamlet") or a.get("suburb") or a.get("municipality"))

    street = a.get("road") or a.get("pedestrian") or a.get("footway")
    if street and a.get("house_number"):
        street = f"{a['house_number']} {street}"

    parts = [street, locality]
    if include_postcode:
        parts.append(a.get("postcode"))

    short = ", ".join(p for p in parts if p)
    return short or loc.address

def amenities_from_osm(properties):
    # convert OSM tags to the shared API amenity names. cleanliness and
    # singleOccupancy do not have equivalent OSM tags, so the importer omits them.
    amenities = {}
    if "toilets:menstrual_products" in properties:
        if properties.get("toilets:menstrual_products") in {"yes", "limited"}:
            amenities["menstrualProductsAvailable"] = True
        else:
            amenities["menstrualProductsAvailable"] = False
    if "changing_table" in properties:
        if properties.get("changing_table") in {"yes", "limited"}:
            amenities["babyChangingStation"] = True
        else:
            amenities["babyChangingStation"] = False
    if "unisex" in properties:
        amenities["unisex"] = True
    if "fee" in properties:
        if properties.get("fee") == "yes":
            amenities["paymentRequired"] = True
        else:
            amenities["paymentRequired"] = False
    if "wheelchair" in properties:
        if properties.get("wheelchair") in {"yes", "limited"}:
            amenities["accessible"] = True
        else:
            amenities["accessible"] = False

    return amenities


def address_from_osm(properties):
    # join complete OSM address fields when the imported record provides all of them.
    try:
        return (
            properties.get("addr:housenumber")
            + " "
            + properties.get("addr:street")
            + ", "
            + properties.get("addr:city")
            + ", "
            + properties.get("addr:state")
            + " "
            + properties.get("addr:postcode")
        )
    except:
        return None


client = MongoClient(os.environ.get("MONGODB_URI", "mongodb://localhost:27017"))
main_json = geojson.load(open("export.geojson"))

nominatim_domain=os.environ.get("NOMINATIM_DOMAIN", None)

# NOTE: Need to manually make a ToiletApp database and add a restrooms collection for this to work
database = client.get_database("ToiletApp")
restrooms = database.get_collection("restrooms")
if nominatim_domain:
    geolocator = Nominatim(user_agent=nominatim_domain, domain="localhost:8080", scheme="http", timeout=10)
else :
    geolocator = None

for feature in main_json["features"]:
    amenities = amenities_from_osm(feature["properties"])
    address = address_from_osm(feature["properties"])
    if address is None and nominatim_domain and geolocator:
        location = geolocator.reverse((feature["geometry"]["coordinates"][1], feature["geometry"]["coordinates"][0]),
                                 exactly_one=True, zoom=18, language="en")
        if location:
            address = short_address(location)

    osm_type = feature.get("type", "unknown")
    document = build_restroom_document(
        feature["properties"].get("name"),
        feature["geometry"]["coordinates"][1],
        feature["geometry"]["coordinates"][0],
        amenities,
        address,
        validate_address=False,
    )
    # use the OSM numeric ID and an "osm-" prefix for imported restroom IDs.
    id = feature["id"].split("/")[1]
    document["restroomId"] = f"osm-{id}"
    restroom_filter = {"geometry": document["geometry"]}
    restrooms.replace_one(restroom_filter, document, upsert=True)

# rebuild indexes after all imported records are saved.
restrooms.drop_indexes()
restrooms.create_index([("geometry", "2dsphere")])
restrooms.create_index("restroomId")
