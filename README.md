# Bestrooms!

## Project Documents

[Bestrooms! Google Drive folder](https://drive.google.com/drive/u/1/folders/1H2LagVsONhPuw8UMwInsZ76GlX-lh1uF)  
*Access is limited to UC Santa Cruz accounts.*

[Bestrooms! Figma designs](https://www.figma.com/design/Qlip0OGx2eUdv8k8W41XXL/Restroom-Finder?node-id=0-1&p=f&t=UlTu3mlv1KqON87L-0)

## Dependencies

Frontend dependencies are listed in [client/package.json](client/package.json).

Backend dependencies are listed in [server/requirements.txt](server/requirements.txt).

## Run Frontend Locally

1. [Install Node.js](https://nodejs.org/en/download)
1. `cd client`
1. `npm install`
1. Install [Expo Go](https://expo.dev/go) on your phone
1. Create an Expo account and log in on the app
1. Additionally, run `npx expo login` to log in on your terminal
1. Run `npm run start` while still in the `client` directory
1. Scan the QR code from the terminal on your mobile device to view the app on your mobile device
1. If you make changes, you may type `r` in the terminal to hot reload the app to reflect your changes

## Running on an emulator
### iOS
- On a Mac, download [XCode](https://apps.apple.com/us/app/xcode/id497799835) from the App Store
- Open the `Device Simulator` app on your computer
- Press the `+` button and select "iPhone" under "Simulators"
- Download an iPhone simulator of your choice
- Open and run the simulator until you see the iPhone homescreen
- Run `npm run ios` in the terminal in the `client` directory
- This should automatically install Expo Go on the iOS emulator and open the app in a development environment

### Android
- Download and install [Android Studio](https://developer.android.com/studio)
- On the landing screen, press the 3 vertical dots and select "Virtual Device Manager"
- Press the `+` button at the top and select the device of your choice
- Once installed, navigate back to the device manager
- Press the play button next to your device and wait to see the Android homescreen
- Run `npm run android` in the terminal in the `client` directory
- This should automatically install Expo Go on the Android emulator and open the app in a development environment

## Run Backend Locally

The Flask server supplies nearby restroom data from MongoDB and saves
user-submitted restrooms there. It is separate from the Expo client so the Python
backend can be built without mixing backend code into the React Native app.

### Set Up Local MongoDB

The API reads restroom data from MongoDB, so MongoDB must be installed and running
before using the restroom endpoints.

1. Follow the mongodb [installation guide](https://www.mongodb.com/docs/manual/administration/install-community/) for your operating system, 
1. Once running, it should be available as a background service, connect to it by starting a session with `mongosh`
1. In mongosh, run the following:
   - `use ToiletApp` (creates the database "ToiletApp")
   - `db.createCollection("restrooms")` (creates the collection "restrooms")
   - `db.createCollection("restroom_ratings")`
   - `db.createCollection("restroom_reports")`
   - `exit`
1. Once that is setup, source the venv (see "Set Up Local Server")
1. cd to `115a-restroom-app/server/app/osm_refuge_import`
1. Run the import command for your terminal to build the basic Santa Cruz database:
   - macOS/Linux: `PYTHONPATH=../.. python import_overpass_json_mongodb.py`
   - Windows PowerShell: `$env:PYTHONPATH='../..'; python import_overpass_json_mongodb.py`
   - Windows Command Prompt: `set PYTHONPATH=../..` followed by `python import_overpass_json_mongodb.py`
1. To confirm the import, in mongosh, run `db.restrooms.countDocuments()`

The backend uses `mongodb://localhost:27017`, the `ToiletApp` database, and the
`restrooms` collection by default. Set `MONGODB_URI`, `MONGODB_DATABASE`, or
`MONGODB_RESTROOMS_COLLECTION` before starting Python to use different values.

If your backend is using mongodb atlas and needs IP addresses to be whitelisted, first make sure you have an atlas administration API key. Then, add `PYTHON_ANYWHERE=<any_val>`, `ATLAS_PID=<your_project_id>`, `ATLAS_PUBKEY=<your_public_key>`, and `ATLAS_PRIVKEY=<your_private_key>` to the environment variables of your flask server.

### Set Up Local Server

1. Open a terminal at the `115a-restroom-app` repository root
1. `cd server`
1. Create a local Python environment: `python3 -m venv .venv`
1. Activate the environment for your terminal:
   - macOS/Linux: `source .venv/bin/activate`
   - Windows PowerShell: `.\.venv\Scripts\Activate.ps1`
   - Windows Command Prompt: `.venv\Scripts\activate.bat`
1. Install dependencies: `python -m pip install -r requirements.txt`
1. Start the API: `python run.py`
   - Keep this terminal running, it is your local backend server

The default backend port is `5001`. If it is already in use, stop the server with
`Control` + `C`, then start it on another port with `PORT=5002 python run.py`.
Keep that terminal running and use the selected port in the URL below.

If environment variables `RATELIMIT_ENABLED` and `FORCE_REPORTS` are found by the app, ratelimits will be disabled and reports will always be flagged with the most recent sent report respectively.

### Nearest-restroom Endpoint

To find the closest restroom near a location, make the request from a second terminal in the virtual environment with:

`curl "http://127.0.0.1:5001/api/restrooms/nearest?latitude=36.9749&longitude=-122.0308"`

The required query parameters are `latitude` and `longitude`. The numbers in the
example URL are not fixed: replace them with the location you want to search.
The Expo app requests the phone's location and uses its coordinates to request
nearby restrooms, so users do not need to type coordinates themselves.

`radius_meters` is optional and defaults to 1000 (allowed range: 100 to 5000).
For example, add `&radius_meters=500` to search within 500 meters. The response
contains either the closest restroom in MongoDB or `"restroom": null` when none
is found.

### Nearby-restrooms Endpoint for Map Pins

To find every restroom within a search radius:

`curl "http://127.0.0.1:5001/api/restrooms/nearby?latitude=36.9749&longitude=-122.0308&radius_meters=1000"`

This response uses the same `Restroom` structure as the nearest-restroom endpoint.
Without selected preferences, restrooms with known cleanliness averages are listed
first from highest to lowest. Restrooms without ratings remain available after rated
restrooms. Equal or unknown scores keep the existing nearby order, which begins with
the closest locations. The Expo map can create one pin for each item in the list. If
no restroom is found, `restrooms` is an empty list (`[]`).

#### Optional Preferences

The map can optionally request restrooms that match a user's selected amenities.
Add one or more boolean query parameters to the nearby-restrooms URL, such as:

`&accessible=true&unisex=true`

Supported preferences are `paymentRequired`, `accessible`, `unisex`,
`singleOccupancy`, `menstrualProductsAvailable`, and `babyChangingStation`.
Use only `true` or `false` as values. The endpoint removes restrooms with a known
conflict, keeps restrooms with missing amenity data, and places confirmed matches
first. Cleanliness scores then order restrooms with the same preference rank.

#### Backend Search Cache

The backend temporarily saves successful nearest and nearby search responses for
five minutes. Repeating the same search can then skip another MongoDB query. A
successful restroom create, amend, rating, or report request clears the saved
searches so changed restroom information appears on the next search. This cache
keeps at most 100 recent search results and exists only while one backend server is
running, so it is separate from any frontend or offline caching.

### Add-restroom Endpoint

`POST /api/restrooms` saves a user-submitted restroom in the local MongoDB
`ToiletApp.restrooms` collection.

The request body needs a restroom name, latitude, and longitude. `amenities` is
optional. The backend creates the `restroomId` and returns the saved restroom with
HTTP status `201`. Address information is not stored yet, so clients should omit
`address` for now.

A string `address` can be supplied as an optional field, and will be accepted
if it geographically matches the latitude and longitude of a location. If it doesn't match, the input will be ignored.

`floor` and `directions` are also optional. Use `floor` for a short label such as
`B1`, `1`, or `2`, and use `directions` for a short description of where the
restroom is inside a building. Floors are limited to 5 characters and directions
are limited to 300 characters.

The accepted amenity names are `paymentRequired`, `accessible`, `unisex`,
`singleOccupancy`, `menstrualProductsAvailable`, and `babyChangingStation`. All
of these amenity values must be `true` or `false`. A submission may also include
an optional `cleanliness` value of `1`, `2`, or `3`. These mean filthy, average,
and pristine. When supplied, it is saved as the restroom's first separate user
rating. A submission with coordinates already in the database returns HTTP status
`409` instead of creating a duplicate.

### Amend-restroom Endpoint

`POST /api/restrooms/amend` updates the name and boolean amenity information for a
restroom that already exists in MongoDB. The request body must include `restroomId`,
`name`, and optionally `amenities`, using the same boolean amenity names as the
add-restroom endpoint. Optional `floor` and `directions` values can also be sent to
update location details. A string `address` can be supplied, and will be accepted
if it geographically matches the latitude and longitude and an existing address does not exist.
Cleanliness is not amended here because it is a separate
anonymous user vote. The response contains the updated restroom with HTTP status
`200`. An unknown `restroomId` returns HTTP status `409`.

### Cleanliness-rating Endpoint

`POST /api/restrooms/<restroomId>/ratings` adds one cleanliness vote to an existing
restroom. Its JSON request body must include `cleanliness` as a whole number: `1`
for filthy, `2` for average, or `3` for pristine. The backend saves every vote
separately and returns HTTP status `201` with the updated restroom and `ratingCount`.
The returned `restroom.amenities.cleanliness` value is the rolling average of all
saved votes. The nearest and nearby restroom endpoints include the same average when
ratings exist, and omit it when there are no votes yet.

### Report-restroom Endpoint

`POST /api/restrooms/<restroomId>/report` lets a user report a condition at an
existing restroom. Replace `<restroomId>` with the ID returned by a nearby or
nearest restroom request. The JSON body must contain a non-empty `reports` object
with one or more of `broken`, `busy`, or `nonexistent`. Each value must be `true`
or `false`. The backend saves reports separately and returns the updated restroom with HTTP
status `201`. The `reports` object may be absent until a restroom receives its
first report.

For `broken` and `nonexistent`, the backend checks the five most recent days with
reports for that condition. The status becomes `true` only when there are reports
on five different days and all reports on those days are `true`. When
`nonexistent` is confirmed, the backend removes the restroom and returns HTTP
status `200` with its `restroomId`. An unknown restroom ID returns HTTP status
`409`.

For `busy`, the backend uses reports from the past 14 days. When both `true` and
`false` reports exist, it compares how spread out their unique report times are
using population standard deviation. If only one group has reports, it uses that
group's value. Equal deviations or no recent busy reports give `false`. This is an
estimate based on submitted reports, not a live occupancy measurement. Statuses are recalculated when a report is submitted, so they do not automatically update when reports become older than 14 days.

### Reference Backend

Stable backend is currently hosted at `CallieLZ.pythonanywhere.com`

### Stop the Backend

1. In the terminal running `python run.py`, `Control` + `C` to stop the Flask server
1. `deactivate` to leave the Python virtual environment, you can close the terminal after that

## Test the Backend

With the virtual environment active, run this command from `server/`:
`python -m unittest discover -s tests`

GitHub Actions also runs this backend test command automatically for pull
requests that change files in `server/`. Frontend-only pull requests do not run
the backend test workflow.
