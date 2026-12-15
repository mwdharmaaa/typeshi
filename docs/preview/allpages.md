# Preview catalogue

Every image is captured by the Playwright flow in `e2e/studio.spec.ts` at 1920x1080, JPEG quality 80. Run `./test.sh` to regenerate the set in chronological order.

| Image | State |
| --- | --- |
| ![01 landing](screenshots/01-landing.jpg) | Landing state with explorer, studio, agent, and terminal open. No file selected. |
| ![02 file view](screenshots/02-file-view.jpg) | `snippets/fizzbuzz.ts` opened in the viewer with the Practice action ready. |
| ![03 practice](screenshots/03-practice.jpg) | Practice mode before the first keystroke, caret at position zero. |
| ![04 practice complete](screenshots/04-practice-complete.jpg) | Every character reproduced, file saved back to the workspace. |
| ![05 agent reply](screenshots/05-agent-reply.jpg) | Streamed agent reply parsed into a code card with Practice and Save file. |
| ![06 focus mode](screenshots/06-focus-mode.jpg) | Explorer and agent hidden while the file and terminal stay open. |
| ![07 file only](screenshots/07-file-only.jpg) | All three panels hidden, the editor takes the full canvas. |
| ![08 restored](screenshots/08-restored.jpg) | Layout restored after a reload, proving panel state persistence. |
| ![09 agent settings](screenshots/09-agent-settings.jpg) | Agent settings dialog with provider preset, model, base URL, and optional key. |
