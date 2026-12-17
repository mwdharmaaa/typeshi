# Preview catalogue

Every image is captured by the Playwright Electron flow in `e2e/electron.spec.ts` at 1920x1080, JPEG quality 80. Run `./test.sh` to regenerate the set in chronological order.

| Image | State |
| --- | --- |
| ![01 landing](screenshots/01-landing.jpg) | Desktop landing state with the Typeshi title bar, workspace switcher, window controls, and all three panels open. |
| ![02 file view](screenshots/02-file-view.jpg) | `snippets/fizzbuzz.ts` opened in the viewer with the Practice action ready. |
| ![03 practice](screenshots/03-practice.jpg) | Practice mode before the first keystroke, caret at position zero. |
| ![04 practice complete](screenshots/04-practice-complete.jpg) | Every character reproduced, file saved back to the workspace. |
| ![05 agent reply](screenshots/05-agent-reply.jpg) | Streamed agent reply parsed into a code card with Practice and Save file. |
| ![06 focus mode](screenshots/06-focus-mode.jpg) | Explorer and agent hidden while the file and terminal stay open. |
| ![07 file only](screenshots/07-file-only.jpg) | All three panels hidden, the editor takes the full canvas. |
| ![08 restored](screenshots/08-restored.jpg) | Layout restored after a reload, proving panel state persistence. |
| ![09 agent settings](screenshots/09-agent-settings.jpg) | Agent settings dialog defaulting to DeepSeek with clickable model choices, base URL, and optional key. |
| ![10 agent saved](screenshots/10-agent-saved.jpg) | Saved agent configuration closed the dialog and updated the header chip to `deepseek-v4-pro`. |
| ![11 workspace switched](screenshots/11-workspace-switched.jpg) | Second workspace loaded with `hello.py`, updated title bar folder, and a terminal session whose working directory follows the new folder. |
