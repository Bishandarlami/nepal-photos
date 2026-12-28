# Bishan Darlami Magar — Nepal Visual Archive

Photo galleries with a 3D map of Nepal. Built from a template by Aaron Agarunov
(https://github.com/agarun/photos).

## Run it

Needs Node 20 or newer.

```sh
npx pnpm@8 install
npx pnpm@8 dev
```

Open http://localhost:3000

## Add photos

Drop `.jpg`, `.png` or `.webp` files into a place folder, then refresh:

```
public/pictures/
  Kathmandu/  Pokhara/  Solukhumbu/  Gorkha/  Chitwan/
  Bhaktapur/  Lalitpur/  Sindhupalchowk/  Tanahun/
```

- Only folders named after a place in `src/data/places.json` are shown.
- Camera settings are read from the file. Editing apps and
  `scripts/webp.sh` can strip them.
- Photos are published exactly as they are, including any GPS location saved in
  them. Remove location data first if that matters.
- iPhone `.heic` files must be exported as `.jpg` first.

## About you

- Edit `src/data/site.ts` for your bio, Instagram, email and main portfolio.
- Save your portrait as `public/images/bishan.jpg`.
- Set `url` in `src/data/site.ts` to your live address so shared links show a
  preview. Replace `public/og-image.jpg` (1200x630) with your own cover photo.

## Add a place to the map

Add a line to `src/data/places.json`, then make a folder with the same name.

## Publish

Push to the `main` branch of your own GitHub repository and set
Settings -> Pages -> Source to "GitHub Actions".

## Map data

Province boundaries, simplified from https://github.com/codexen/nepalgeojson (MIT).
They include Kalapani and Limpiyadhura, as on Nepal's official map.
