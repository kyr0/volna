# Assets and provenance

- The tutors are local derivatives of the CC0 MPFB model from [TalkingHead](https://github.com/met4citizen/TalkingHead/blob/7dfb8c08d76ade04d399c9f93347d606cfa426f1/avatars/mpfb.glb). The [model notice](public/avatar/NOTICE.txt) records the source and changes. Three.js renders the rig, bones and expression targets. The background is an original generated still of a café overlooking a canal. The 3D model is independent of the still.
- The [Defuss talking head example](https://github.com/kyr0/defuss/tree/4ddb290567db95aa97eb1594d99f7b2afa6c2b8a/examples/vad-three.js-talking-head) informed the browser audio and avatar integration. The app uses the Silero entry point of [defuss-vad](https://github.com/kyr0/defuss/tree/4ddb290567db95aa97eb1594d99f7b2afa6c2b8a/packages/vad). The build copies the [Silero](https://github.com/snakers4/silero-vad) model and [ONNX Runtime](https://github.com/microsoft/onnxruntime) WebAssembly files from installed packages.
- [defuss-shadcn](https://github.com/kyr0/defuss-shadcn) supplies all UI components. Manrope covers Latin and Cyrillic. Lucide supplies icon paths. Version pins and dependencies are in `package.json` and `bun.lock`. The project includes the installed component reference and the compressed defuss-vae plugin from Backplane.
- Card and scene illustrations use [Twemoji](https://github.com/jdecked/twemoji) graphics by Twitter and contributors under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The generator extracts, scales and combines paths with original environments, gradients and shadows. Every generated SVG includes the attribution. The [optimized SVG package](https://www.npmjs.com/package/@twemoji/svg) is pinned at 15.0.0. See the [package license](vendor/twemoji/LICENSE).
- The 100 dialogues and translations were written for Volna. The offline files are synthetic speech from local Piper inference. No Piper voice models are bundled. The Russian microphone fixture is a resampled lesson line with silence on both sides.

| Language | Piper model card | Dataset information in the card |
| --- | --- | --- |
| Russian | [Irina medium](https://huggingface.co/rhasspy/piper-voices/blob/main/ru/ru_RU/irina/medium/MODEL_CARD) | RHVoice, license unknown |
| English | [Lessac medium](https://huggingface.co/rhasspy/piper-voices/blob/main/en/en_US/lessac/medium/MODEL_CARD) | Lessac Blizzard 2013, separate dataset terms |
| German | [Kerstin medium](https://huggingface.co/rhasspy/piper-voices/blob/main/de/de_DE/kerstin/medium/MODEL_CARD) | CC0 dataset |
| Russian, Maxim | [Denis medium](https://huggingface.co/rhasspy/piper-voices/blob/main/ru/ru_RU/denis/medium/MODEL_CARD) | CC0 dataset |
| German, additional clips | [Thorsten medium](https://huggingface.co/rhasspy/piper-voices/blob/main/de/de_DE/thorsten/medium/MODEL_CARD) | CC0 dataset |

Rights for public redistribution of the generated voices have not been independently established. The synthetic recordings have not been audited by a native-speaker panel. For a public release, review the voice terms or regenerate the recordings and test fixture with voices cleared for that use.
