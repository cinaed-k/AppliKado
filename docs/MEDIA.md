# Bundled photographs and type

These are illustrative stock photographs. The people pictured do not represent fictional applicants, grantees or partners. Images are resized to WebP and served locally. The [Pexels License](https://www.pexels.com/license/) permits use and modification under its conditions.

| File | Photographer | Source |
| --- | --- | --- |
| campus.webp | Zen Chung | https://www.pexels.com/photo/5538614/ |
| corridor.webp | Zen Chung | https://www.pexels.com/photo/5538600/ |
| notebook.webp | Zen Chung | https://www.pexels.com/photo/5538327/ |
| terrace.webp | Zen Chung | https://www.pexels.com/photo/5538589/ |
| studio.webp | Kampus Production | https://www.pexels.com/photo/5940844/ |
| workshop.webp | Kampus Production | https://www.pexels.com/photo/5940827/ |
| mangrove.webp | Teofilo Narvaez | https://www.pexels.com/photo/13710992/ |
| swatches.webp | Noemí Jiménez | https://www.pexels.com/photo/37663439/ |
| circuits.webp | Chengxin Zhao | https://www.pexels.com/photo/15470540/ |

Barlow Condensed and DM Sans were distributed through Fontsource. The two SIL Open Font License texts are included in src/fonts and dist/fonts. AppliKado’s wordmark and A-and-checkmark graphic are original to this project.

## Final UI polish illustrations

`src/media/empty-{saved,applications,notifications,search,calendar,profile}.webp` are six generated illustrations created for AppliKado and converted to compact WebP files. They are decorative, use empty alternative text, and are separate from the existing logo and stock photography assets. Both builds copy these files from `src/media` automatically.

## Phase 19: licensed location photography

These external thumbnail sources are shown with author and CC BY-SA 4.0 license links in the website. The image host resizes them; CSS may crop them. Local illustrative fallbacks remain available.

| Subject | Photographer | Source |
| --- | --- | --- |
| QCU campus | Gdfrdymldo1999 | https://commons.wikimedia.org/wiki/File:Novaliches_Quezon_City_District_Metro_Manila_17.jpg |
| Benilde facade | Ralff Nestor Nacor | https://commons.wikimedia.org/wiki/File:De_La_Salle_-_College_of_Saint_Benilde,_Malate,_Manila,_Nov_2026.jpg |
| San Juan City Hall | Ralff Nestor Nacor | https://commons.wikimedia.org/wiki/File:San_Juan_City_Hall,_Metro_Manila,_Oct_2026.jpg |

License: https://creativecommons.org/licenses/by-sa/4.0/. Other photographs are illustrative, not pictures of actual applicants or event participants. No organizer poster has been copied.

## Phase 19.1 local-first delivery

Original licensed JPEGs use `src/media/location-qcu.jpg`, `location-benilde.jpg` and `location-sanjuan.jpg` when supplied. The online build attempts to bundle the exact Wikimedia originals; otherwise the renderer tries the remote source and then the labeled stock fallback. See [COPYRIGHT-COMPLIANCE.md](COPYRIGHT-COMPLIANCE.md) for manual download links and license details. `/credits` centralizes attribution and the copyright concern procedure. New editor image associations require declared rights. A declaration is not independent verification.
