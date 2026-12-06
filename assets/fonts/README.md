# Fonts for generated images

Static cuts of Newsreader for the share-image route in `app/`. `next/og` reads only ttf, otf and woff, and the site's own fonts are bundled as variable woff2.

Each file is one instance of the variable font in `@fontsource-variable/newsreader` 5.3.0, at the weight and optical size in its name, subset to Basic Latin plus the punctuation Diversify copy uses. Newsreader is licensed under the SIL Open Font License 1.1 (see `LICENSE`).

To cut them again with [fontTools](https://github.com/fonttools/fonttools) (needs the `brotli` package for woff2):

```sh
fonttools ttLib.woff2 decompress node_modules/@fontsource-variable/newsreader/files/newsreader-latin-standard-normal.woff2 -o newsreader-variable.ttf

# Repeat for wght=600 opsz=72 and wght=400 opsz=44.
fonttools varLib.instancer newsreader-variable.ttf wght=600 opsz=72 -o instance.ttf
pyftsubset instance.ttf --unicodes="U+0020-007E,U+00A0,U+00B7,U+2013,U+2014,U+2018,U+2019,U+201C,U+201D,U+2026" \
  --layout-features=kern,liga --no-hinting --output-file=assets/fonts/newsreader-wght600-opsz72.ttf
```
