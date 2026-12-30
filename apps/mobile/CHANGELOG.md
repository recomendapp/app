# mobile

## [1.9.0](https://github.com/recomendapp/app/compare/mobile@v1.8.2...mobile@v1.9.0) (2026-12-30)


### Features

* **mobile:** capture the onboarding screenshots from the showcase stack with Maestro ([#141](https://github.com/recomendapp/app/issues/141)) ([192141a](https://github.com/recomendapp/app/commit/192141a8509568c27cdcd362994e19d15946d450))
* **mobile:** lay out the store screenshots from the showcase captures, in English and French ([#142](https://github.com/recomendapp/app/issues/142)) ([85f4672](https://github.com/recomendapp/app/commit/85f46728890b494951b1f071696f4c123f77a43b))
* **mobile:** list the iPhone Duo screenshots in the App Store listing ([#144](https://github.com/recomendapp/app/issues/144)) ([11ad77c](https://github.com/recomendapp/app/commit/11ad77cd73b443b2c1e9027f66eb94fb260df4f5))
* **mobile:** offer the store update from settings ([#122](https://github.com/recomendapp/app/issues/122)) ([5d93ea0](https://github.com/recomendapp/app/commit/5d93ea05ee4f85b099f68a0a89dfa8afe618bc05))
* **mobile:** rework the onboarding layout and animations ([#125](https://github.com/recomendapp/app/issues/125)) ([a1223b7](https://github.com/recomendapp/app/commit/a1223b7abb8b9a9148ccc2c808ff44d4d7a82017))
* serve the onboarding tour from the API, by app version and device ([#139](https://github.com/recomendapp/app/issues/139)) ([7b68939](https://github.com/recomendapp/app/commit/7b68939e24986bb487e2df74ab82c9f056cfdc94))


### Bug Fixes

* **mobile:** keep the onboarding steps clear of the status bar ([#126](https://github.com/recomendapp/app/issues/126)) ([870e937](https://github.com/recomendapp/app/commit/870e9377a1c2c9d5ce1bb392dfff6ad4763a93fd))
* **mobile:** make the toast action button respond to taps ([#121](https://github.com/recomendapp/app/issues/121)) ([13d8a11](https://github.com/recomendapp/app/commit/13d8a1112c11cd9ea66ba4b17b40443b06dec914))
* **mobile:** rewrite the web's links before routing, and translate the not-found screen ([#143](https://github.com/recomendapp/app/issues/143)) ([44ca2cf](https://github.com/recomendapp/app/commit/44ca2cf43d5bac429f11695cf73dc8cbaab7139d))
* **mobile:** show only the toast for a notification received with the app open ([#146](https://github.com/recomendapp/app/issues/146)) ([c08e74b](https://github.com/recomendapp/app/commit/c08e74b56a8f9dd68e2252e9985439bbe7bf09fc))
* paginate the film and tv series casting ([#127](https://github.com/recomendapp/app/issues/127)) ([7eed556](https://github.com/recomendapp/app/commit/7eed55638783788f44cde619a7366353ff684c2f))
* switch React Query first-load checks to isPending ([#129](https://github.com/recomendapp/app/issues/129)) ([6b9c673](https://github.com/recomendapp/app/commit/6b9c673796a9c4953d89ad1ce24b7f33d9dc8d7d))

## [1.8.2](https://github.com/recomendapp/app/compare/mobile@v1.8.1...mobile@v1.8.2) (2026-12-10)


### Bug Fixes

* **mobile:** update Expo SDK 58 packages to the versions it expects ([#117](https://github.com/recomendapp/app/issues/117)) ([16ecbec](https://github.com/recomendapp/app/commit/16ecbecf71d6f8de72286937ed0a720d943260ca))

## [1.8.1](https://github.com/recomendapp/app/compare/mobile@v1.8.0...mobile@v1.8.1) (2026-12-09)


### Bug Fixes

* **mobile:** drop the doubled bottom inset in Android tab screens ([#114](https://github.com/recomendapp/app/issues/114)) ([c25a433](https://github.com/recomendapp/app/commit/c25a4338409830b0ff4ef81ace3975ca4e3e4a5a))
* **mobile:** sheet insets, auth sheets and floating bar ([#105](https://github.com/recomendapp/app/issues/105)) ([0cb37b9](https://github.com/recomendapp/app/commit/0cb37b9e35c5d55dbf92d3ca1c9cd89b5d6699c1))
* **mobile:** show the version an OTA update shipped as in settings ([#110](https://github.com/recomendapp/app/issues/110)) ([dfd6494](https://github.com/recomendapp/app/commit/dfd64942202e8de736f60d903b3b36ef2bfa86ec))

## [1.8.0](https://github.com/recomendapp/app/compare/mobile@v1.7.0...mobile@v1.8.0) (2026-11-26)


### Features

* **auth:** hand the verified email's session over to the app ([#97](https://github.com/recomendapp/app/issues/97)) ([e51275c](https://github.com/recomendapp/app/commit/e51275cc1ee4a19ad68dba59c95f1cab667e0665))
* **mobile:** move to Expo SDK 58 and rebuild the auth flow on form sheets ([#92](https://github.com/recomendapp/app/issues/92)) ([b2c9790](https://github.com/recomendapp/app/commit/b2c9790c18975c44e6b173efe869cd68cfc3a022))
* **mobile:** rebuild the user profile as tabs under a shared collapsing header ([#102](https://github.com/recomendapp/app/issues/102)) ([00a5eed](https://github.com/recomendapp/app/commit/00a5eed2d942661102ccc88693473010660ec542))
* **repo:** 43 locales, per-language fallbacks and a translation CI gate ([#87](https://github.com/recomendapp/app/issues/87)) ([99438d7](https://github.com/recomendapp/app/commit/99438d78b5c3e8c2fa3bdfe28c803c7e85a43a95))


### Bug Fixes

* **auth:** stop a sign-in from aborting the app, and redirect gates instead of pushing them ([#99](https://github.com/recomendapp/app/issues/99)) ([f72261e](https://github.com/recomendapp/app/commit/f72261ed30fc6b5cb51e1f82cdbe8783a397a5ce))
* **mobile:** give the profile the system's own scrolling ([#104](https://github.com/recomendapp/app/issues/104)) ([4a4f775](https://github.com/recomendapp/app/commit/4a4f7757ef32c2b68618c685e10f0995874e153a))

## [1.7.0](https://github.com/recomendapp/app/compare/mobile@v1.6.0...mobile@v1.7.0) (2026-10-11)


### Features

* **api:** expose the API as an OAuth 2.1 protected MCP server ([#71](https://github.com/recomendapp/app/issues/71)) ([4d80859](https://github.com/recomendapp/app/commit/4d808599a670e0f7ec715bc3e8a51cbebf008ec2))
* **api:** typed error DTOs with machine-readable code discriminant ([#70](https://github.com/recomendapp/app/issues/70)) ([5992750](https://github.com/recomendapp/app/commit/5992750fa027cfb3d0c0c36b1af846fb4499edd7))
* enforce mobile app version compatibility with automatic force-update ([#81](https://github.com/recomendapp/app/issues/81)) ([00f6a3a](https://github.com/recomendapp/app/commit/00f6a3a4fada199643d47d4fae1ad791ce652edc))
* **mobile:** add review sharing to story ([#82](https://github.com/recomendapp/app/issues/82)) ([16d3408](https://github.com/recomendapp/app/commit/16d3408b71441851e8a9bbc6c94b92095b8c10e0))
* **mobile:** improve review interactions ([#68](https://github.com/recomendapp/app/issues/68)) ([394de75](https://github.com/recomendapp/app/commit/394de753e53885d2fc014ada4b2b805cba7e5c72))


### Bug Fixes

* **api:** validate response DTOs ([#67](https://github.com/recomendapp/app/issues/67)) ([e7f8cc4](https://github.com/recomendapp/app/commit/e7f8cc46178f5c71137b7b4443c4cdb1925fc122))
* **mobile:** animate startup splash ([#66](https://github.com/recomendapp/app/issues/66)) ([420dc6f](https://github.com/recomendapp/app/commit/420dc6f780d507bff8340b9572220fc54875652d))

## [1.6.0](https://github.com/recomendapp/app/compare/mobile@v1.5.1...mobile@v1.6.0) (2026-09-19)


### Features

* add sender avatar and media poster images to push notifications ([#59](https://github.com/recomendapp/app/issues/59)) ([130158b](https://github.com/recomendapp/app/commit/130158b0c4d6ef52e8160320ed6cfbad44b82b6f))
* **mobile:** add home screen widgets for watchlist and recos ([#65](https://github.com/recomendapp/app/issues/65)) ([2159258](https://github.com/recomendapp/app/commit/21592581b2f6e0f4e9d0036f11e401181466203e))
* **mobile:** support asymmetric safe area insets for foldable devices ([#63](https://github.com/recomendapp/app/issues/63)) ([abb6715](https://github.com/recomendapp/app/commit/abb6715eb3dda7e7114a91661b69325606cd8324))
* **repo:** review comments/likes, push notifications, test infra ([#60](https://github.com/recomendapp/app/issues/60)) ([a191a8f](https://github.com/recomendapp/app/commit/a191a8f74c4b829380141568419fc10218ffc31d))


### Bug Fixes

* **mobile:** correct recos date sort and keep stale query data visible ([#64](https://github.com/recomendapp/app/issues/64)) ([4167fdb](https://github.com/recomendapp/app/commit/4167fdb2e5dac652de88895da99d4a8bfa7713e2))
* **mobile:** pin pnpm version + save fingerprint after standalone builds ([#45](https://github.com/recomendapp/app/issues/45)) ([caf1c18](https://github.com/recomendapp/app/commit/caf1c180648197ea8e619dc646698a9aba5e6969))
* **repo:** add GitHub star links and pinned items label ([#52](https://github.com/recomendapp/app/issues/52)) ([4dc917a](https://github.com/recomendapp/app/commit/4dc917a6093619f5ff49007513ca778c63efada1))
* resolve push notification delivery and iOS 27 launch/build crash ([#54](https://github.com/recomendapp/app/issues/54)) ([665e662](https://github.com/recomendapp/app/commit/665e6620340b6d6a54aed8472ed077eee18f7706))

## [1.5.1](https://github.com/recomendapp/app/compare/mobile@v1.5.0...mobile@v1.5.1) (2026-09-02)


### Bug Fixes

* **mobile:** add legal links and a coordinated rate-app prompt ([#40](https://github.com/recomendapp/app/issues/40)) ([a4740c3](https://github.com/recomendapp/app/commit/a4740c3f84ceed206eaa875bbc3f375cc6190ad0))
* **mobile:** stop welcome flow from re-opening right after it closes ([#38](https://github.com/recomendapp/app/issues/38)) ([9af4e96](https://github.com/recomendapp/app/commit/9af4e96f1b6533fbd6973b4c8851fc6af8c1c093))
* resolve Sentry CLI module not found error ([522e0ea](https://github.com/recomendapp/app/commit/522e0ea6ae8b1531b08844d46054d840764bf5f6))

## [1.5.0](https://github.com/recomendapp/app/compare/mobile@v1.4.2...mobile@v1.5.0) (2026-08-30)


### Features

* add import/export catalog, deep-linkable modals, libs/ui, and post-signup onboarding ([#31](https://github.com/recomendapp/app/issues/31)) ([4993aed](https://github.com/recomendapp/app/commit/4993aed208f7a5b72dadbb12c3d144021438b180))
* add playlist duplication for premium users ([#34](https://github.com/recomendapp/app/issues/34)) ([0b8a5d6](https://github.com/recomendapp/app/commit/0b8a5d661d31e8a4fb38bc72c9e26fc3588d48f4))
* add profile pinned items feature ([#35](https://github.com/recomendapp/app/issues/35)) ([b954b8b](https://github.com/recomendapp/app/commit/b954b8badc40d2166225a78647770812e6dffe91))
* **mobile:** add data import flow and post-signup welcome experience ([#33](https://github.com/recomendapp/app/issues/33)) ([bdab28c](https://github.com/recomendapp/app/commit/bdab28c470ac48936d5aa328cd25a4efcd8ccfcc))


### Bug Fixes

* refactor server error handling and refine pinned items UI ([#36](https://github.com/recomendapp/app/issues/36)) ([050eea8](https://github.com/recomendapp/app/commit/050eea88b952a5f29417aef7e98d679ab3442f2c))

## [1.4.2](https://github.com/recomendapp/app/compare/mobile@v1.4.1...mobile@v1.4.2) (2026-08-26)


### Bug Fixes

* **mobile:** prevent splash screen from freezing forever on cold start ([#29](https://github.com/recomendapp/app/issues/29)) ([3f52594](https://github.com/recomendapp/app/commit/3f5259455c18b8a804d604f36e0faabe92f0b6fb))

## [1.4.1](https://github.com/recomendapp/app/compare/mobile@v1.4.0...mobile@v1.4.1) (2026-08-25)


### Bug Fixes

* **mobile:** fix share options (save to library, error toast, Instagram Stories) ([#25](https://github.com/recomendapp/app/issues/25)) ([e05791e](https://github.com/recomendapp/app/commit/e05791e51a1debfbda5179b3989d6c7013880ef4))

## [1.4.0](https://github.com/recomendapp/app/compare/mobile@v1.3.0...mobile@v1.4.0) (2026-08-18)


### Features

* **mobile:** force release for UI refactor ([222e99a](https://github.com/recomendapp/app/commit/222e99abcc5a9c7d05d0e02c5e23f9a4d121bcd9))
* **mobile:** upgrade expo sdk to 57 ([#21](https://github.com/recomendapp/app/issues/21)) ([c1d568e](https://github.com/recomendapp/app/commit/c1d568ea5a8cfe2005a954701bdda9eac2431433))


### Bug Fixes

* **mobile:** implement episode logging and migrate to global realtime websockets ([#22](https://github.com/recomendapp/app/issues/22)) ([9d79ab5](https://github.com/recomendapp/app/commit/9d79ab595a52006450501801ea5bc70be641bc85))

## [1.3.0](https://github.com/recomendapp/app/compare/mobile@v1.2.0...mobile@v1.3.0) (2026-06-25)


### Features

* **auth:** integrate session management ([#14](https://github.com/recomendapp/app/issues/14)) ([b3f1fff](https://github.com/recomendapp/app/commit/b3f1fff2a5b296971439a62c8257d93cca2da91d))

## [1.2.0](https://github.com/recomendapp/app/compare/mobile@v1.1.2...mobile@v1.2.0) (2026-05-20)


### Features

* **mobile:** switch runtime version policy to fingerprint ([#12](https://github.com/recomendapp/app/issues/12)) ([962cff5](https://github.com/recomendapp/app/commit/962cff5fd793f93a9d54b9c0b75620d2d2417c01))

## [1.1.2](https://github.com/recomendapp/app/compare/mobile@v1.1.1...mobile@v1.1.2) (2026-05-20)


### Bug Fixes

* **mobile:** standardize empty and error states across screens ([#10](https://github.com/recomendapp/app/issues/10)) ([1d9edee](https://github.com/recomendapp/app/commit/1d9edee3d7538c35b3f4148b42cf4e27153fee9a))

## [1.1.1](https://github.com/recomendapp/app/compare/mobile@1.1.0...mobile@v1.1.1) (2026-05-19)


### Bug Fixes

* **mobile:** apply patch 1.1.1 ([87a98bf](https://github.com/recomendapp/app/commit/87a98bf388d3d49ebb241f6502f70d10530ab0f5))

## 1.1.0

### Minor Changes

- 1d06a5d: feat: migrate text editor to native Markdown using react-native-enriched-markdown, replacing HTML for better performance and native rendering.
