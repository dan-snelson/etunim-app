# Wiki generator

The [wiki](https://github.com/dan-snelson/etunim-app/wiki) is generated from the app's in-app Help (`Etunim/Features/Settings/HelpView.swift` in the app repository, checked out next to this one as `../Etunim`). Do not edit it on GitHub.

Help is read from the app's `origin/main`, as of the last `git fetch` there, so the wiki describes only what is released. To preview Help from another branch, give the generator a file with `--source` and a folder outside this repository with `--out`.

Run from the repository root:

```sh
node --test scripts/wiki/          # test the generator
node scripts/wiki/generate.mjs     # regenerate wiki/ from HelpView.swift
scripts/wiki/publish.sh            # regenerate and push to the wiki
```

The wiki is English only.
