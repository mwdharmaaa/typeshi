# Preview catalogue

Every image is captured by the Playwright Electron flow in `e2e/electron.spec.ts` at 1920x1080, JPEG quality 80. Run `./test.sh` to regenerate the set in chronological order.

| Image | State |
| --- | --- |
| ![01 landing](screenshots/01-landing.jpg) | Desktop landing state with the Typeshi title bar, workspace switcher, window controls, and all three panels open. |
| ![02 file view](screenshots/02-file-view.jpg) | `snippets/fizzbuzz.ts` opened in the editable line-numbered editor with Copy, Save, and optional Practice actions. |
| ![03 practice](screenshots/03-practice.jpg) | Practice mode before the first keystroke, caret at position zero, with the labeled Exit practice control in the header. |
| ![04 practice complete](screenshots/04-practice-complete.jpg) | Every character reproduced, file saved back to the workspace. |
| ![05 agent reply](screenshots/05-agent-reply.jpg) | Streamed agent reply parsed into a line-numbered code card with Save file, Reference, and Practice actions. |
| ![05a reference split](screenshots/05a-reference-split.jpg) | Editable `fizzbuzz.ts` marked Modified beside the resizable AI reference pane with line numbers, syntax highlighting, and the pinned `src/use-debounce.ts` tab. |
| ![05b reference maximized](screenshots/05b-reference-maximized.jpg) | Maximized reference pane spanning the center workspace with line numbers, syntax highlighting, and the pinned `src/use-debounce.ts` tab. |
| ![06 focus mode](screenshots/06-focus-mode.jpg) | Explorer and agent hidden while the file and terminal stay open. |
| ![07 file only](screenshots/07-file-only.jpg) | All three panels hidden, the editor takes the full canvas. |
| ![08 restored](screenshots/08-restored.jpg) | Layout restored after a reload, proving panel state persistence. |
| ![09 agent settings](screenshots/09-agent-settings.jpg) | Agent settings dialog defaulting to DeepSeek with clickable model choices, base URL, and optional key. |
| ![10 agent saved](screenshots/10-agent-saved.jpg) | Saved agent configuration closed the dialog and updated the header chip to `deepseek-v4-pro`. |
| ![11 workspace switched](screenshots/11-workspace-switched.jpg) | Second workspace loaded with `hello.py`, updated title bar folder, and a terminal session whose working directory follows the new folder. |
