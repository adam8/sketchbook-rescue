# Sketchbook Rescue

A side-scrolling arcade rescue game with four aliens redrawn from sketchbook art. Fly with the arrow keys or WASD, fire with Space, and pause with Esc. Bring three crew members back to the rescue pad.

## Play locally

From the repository root, run `python3 -m http.server 3000 --directory public` and open `http://localhost:3000/`.

## Deploy with Cloudflare Pages

Connect this repository to a Pages project. Use `main` as the production branch, select **None** for the framework preset, leave the build command empty, and set the build output directory to `public`. With production branch deployments enabled, pushes to `main` deploy automatically.
