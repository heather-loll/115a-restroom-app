from geopy.geocoders import Nominatim
from geopy.distance import geodesic

#used so mock can override the user agent to a random string to prevent rate limiting
def get_geolocator():
    return Nominatim(user_agent="restroom-app")

def valid_address(address, latitude, longitude):
    try:
        geolocator = get_geolocator()
        location = geolocator.geocode(address)
        distance = geodesic((location.latitude, location.longitude), (latitude, longitude)).meters
        if distance < 50:
            return True
        else:
            return False
    except Exception as error:
        return False
