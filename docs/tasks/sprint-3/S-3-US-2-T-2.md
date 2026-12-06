---
id: S-3-US-2-T-2
story: US-3.2
sprint: 3
assignee: Heather Hernandez
estimate_hours: 2
---

# Connect map api to bathroom score information

## Description

Implements US 3.2 by using an API wrapper function to call the backend API and renders that information into a bottom sheet. Should show the rating on a sliding scale based on the backend's reported average. Restroom amenity display is out of scope, this just serves for showing cleanliness scores to the user.

## Specs

- Map points are rendered on app startup
- API already hydrates all map points with complete information so no additional fetch is needed
- Renders restroom score in a bottom sheet
- Uses dedicated component for cleanliness rating to practice good modularity

## Requirements

- Get data from the API
- Ensure information sheet appears when a map point is selected
- Show a cleanliness score in a glancable status bar along a dirty to pristine scale.
- Doesn't change the API implementaton to achieve this
- Doesn't display any amenity information since its out of scope

## Acceptance criteria

1. A restroom with no cleanliness ratings will tell the user that the restroom is not rated
2. A restroom with ratings will show those ratings along a sliding scale
3. Rated restrooms should show a message explaining what the average means.
4. Looks like the figma design specification
5. Renders properly on iOS and Android
