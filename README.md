# AI Rock Music Lab

A browser app to create music with:

- **Rhythm Box**: 16-step rock drum sequencer
- **Rock instruments**: guitar, bass, lead buttons
- **Xylophone**: playable chromatic bar set
- **AI Text → Sound**: free in-browser sentiment model to convert text prompt into instrument + melodic pattern
- **AI Voice → Instrument**: free speech-command AI model maps spoken words to instrument notes

## Run

```bash
python3 -m http.server 4173
```

Open `http://localhost:4173`.

## Notes

- Everything runs in-browser with free models/CDNs.
- First AI load may take some time due to model downloads.
- Microphone permission is required for Voice → Instrument.
