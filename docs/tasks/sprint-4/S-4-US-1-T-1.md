---
id: S-4-US-1-T-1
story: US-4.1
sprint: 4
assignee: Heather Hernandez
estimate_hours: 2
---

# Cache recent restroom responses locally on the frontend

## Description

In addition to the backend caching responses, the frontend should have a cache of restrooms on the map so they can be rendered on app startup. This provides visually quicker load times since the map will be populated with restroom locations while it is waiting for a response from the backend. It also helps in the case of poor a poor network connection or API failure to allow the app to still be useable even if it can't get live information from the API.

## Specs

- Should use the MMKV library to store restroom points persistently
- Should maintain existing state management for restroom points, just with an MMKV wrapper

## Requirements

- Should store all information affiliated with a restroom point
- Should always prioritize live API data, caching is only for a fallback
- Should update the cache every time new data is received from the API
- Should not use any new libraries

## Acceptance criteria

1. Loads all restrooms from cache on startup
2. Replaces loaded restrooms with live data once the API responds
3. Updates cache with new data once the API responds
4. Only fails to load restrooms when there is a network/API failure AND a cache miss
