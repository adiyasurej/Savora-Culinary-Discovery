# SAVORA — Culinary Discovery Platform

Web Development Internship | Task 3 — Advanced Styling and JavaScript

SAVORA is a fictional, non-commercial educational recipe discovery website.
It is built using HTML5, CSS3 and vanilla JavaScript, with no build tools or paid APIs.

## Pages
- Discover: interactive three-slide carousel, featured recipes, random refresh.
- Recipes: live search by name, ingredient, category or cuisine, sorting and incremental display.
- Cookbook: save, search and remove recipes.
- Meal planner: reusable weekly plan with custom meals or saved recipes.
- Quiz: five questions per attempt, three topic choices plus mixed mode, timer, answer feedback and history.
- Dashboard: saved recipes, unique views, planned meals, quiz scores, category breakdown and JSON export.

## Task 3 requirements
- Responsive design: CSS Flexbox, Grid and media queries at 1050, 850 and 540 px.
- Interactive JavaScript quiz AND image carousel.
- Live API data: fetch(), async/await, JSON, loading states, error handling and request cancellation.
- LocalStorage for favourites, theme, meal plans, quiz history and unique recipe views.

## Run locally (Windows PowerShell)
    cd "$HOME\Documents\Savora"
    python -m http.server 5502

Open http://localhost:5502/ in Chrome or Edge. If python is unavailable, try
`py -m http.server 5502` or VS Code Live Server.

## API and assets
TheMealDB: https://www.themealdb.com/api.php
Terms: https://www.themealdb.com/terms_of_use.php
The free test key 1 is used for educational development. App-store releases
require a supporter key. This website is an educational demo, not a commercial service.
Recipes and photographs are retrieved from TheMealDB and credited on the website.
The SVG logo and placeholder artwork are original project assets.
Internet access is needed for fresh recipe data and remote photography.
If API access fails, the website shows an explicit error with retry instructions.
Quiz questions are included locally; they do not come from the recipe API.

## Storage and privacy
Data is saved in the current browser and origin, not on a server.
LocalStorage is not cloud synchronisation. Clearing site data deletes local records.
The JSON export includes saved recipes, planning entries, quiz history and views.
No user accounts, purchases or actual food ordering are provided.

## Developer
Adiya Surej — B.E. Computer Science and Engineering
