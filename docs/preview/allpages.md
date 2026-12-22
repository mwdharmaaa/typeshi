# Preview catalogue

Every image is captured by the Playwright Electron flows in `e2e/electron.spec.ts`, `e2e/project-flow.spec.ts`, and `e2e/run-flow.spec.ts` at 1920x1080, JPEG quality 80. Run `./test.sh` to regenerate the set in chronological order.

| Image | State |
| --- | --- |
| ![01 landing](screenshots/01-landing.jpg) | Desktop landing state with the Typeshi title bar, workspace switcher, window controls, and all three panels open. |
| ![02 file view](screenshots/02-file-view.jpg) | `snippets/fizzbuzz.ts` opened in the editable line-numbered editor with Copy, Save, Run, and optional Practice actions. |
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
| ![12 run editor control](screenshots/12-run-editor-control.jpg) | `snippets/run-demo.ts` open in the editor with Copy, Save, primary Run, the Run options chevron, and Practice, with no idle Output panel rendered. |
| ![13 run success](screenshots/13-run-success.jpg) | Output panel open under the editor showing `node snippets/run-demo.ts`, `exit 0`, elapsed time, stdout lines, and the red stderr tip with the interactive terminal still below. |
| ![14 run running](screenshots/14-run-running.jpg) | `long-task.js` mid-run with running status, live elapsed timer, streamed heartbeat output, and the red Stop action in the Output header. |
| ![15 run stopped](screenshots/15-run-stopped.jpg) | Resized Output panel after Stop shows stopped status, final duration, and captured heartbeats with the Stop action removed. |
| ![16 run keyboard edited](screenshots/16-run-keyboard-edited.jpg) | Dirty `run-demo.ts` draft saved and executed through Ctrl+Enter, with the new output line and no Modified chip left behind. |
| ![17 run failure](screenshots/17-run-failure.jpg) | `failing.py` finished with `exit 3`, showing light stdout and danger-red stderr after ANSI escape stripping. |
| ![18 run unsupported](screenshots/18-run-unsupported.jpg) | `unsupported.tsx` triggered a clear `No runner configured for .tsx files` error inside the Output panel with no command chip. |
| ![19 run persisted](screenshots/19-run-persisted.jpg) | Reload kept the empty Output hidden, reopened the saved `run-demo.ts` draft, and a fresh Run reused the persisted resized Output height with `exit 0` output visible. |
| ![20 run html preview](screenshots/20-run-html-preview.jpg) | `preview-demo.html` opened from Run renders in a floating browser-like Preview window over a dimmed backdrop with path chip, local status, Reload preview, and Close preview X button beside the white iframe canvas. |
| ![21 run html edited preview](screenshots/21-run-html-edited-preview.jpg) | After closing the preview, editing `preview-demo.html`, and pressing Ctrl+Enter, the floating Preview reopens with the saved draft and the new Edited and rerun from the editor line in the rendered card. |
| ![22 run html reloaded preview](screenshots/22-run-html-reloaded-preview.jpg) | Reload preview after an external disk edit refreshes the floating iframe with the new Reloaded after disk edit line while the window chrome stays in place. |
| ![23 run options](screenshots/23-run-options.jpg) | The Run options menu is open beside Run, listing Active file `index.js` with Ctrl+Enter and Project `Run project npm run start`, while the Agent footer shows `Context: index.js`. |
| ![24 project run](screenshots/24-project-run.jpg) | The project command `npm run start` ran in the workspace root through the Output panel and printed `two-file project ok` from `index.js` plus `helper.js` with `exit 0`. |
| ![25 output idle removed](screenshots/25-output-idle-removed.jpg) | After Clear, the Output panel and its resizer are completely gone, leaving the editor full height with no idle placeholder while the Agent footer still shows the active file context. |
| ![26a run css source](screenshots/26a-run-css-source.jpg) | `snippets/preview-demo.css` is open in the editor with the CSS chip, Run action, and `Context: snippets/preview-demo.css`, with no idle Output panel rendered. |
| ![26 run css preview](screenshots/26-run-css-preview.jpg) | Running the CSS file resolved the linked `snippets/preview-demo.html` page and opened it in the floating browser-like Preview window with the dark rounded card styles, script text, Reload preview, and Close preview X button applied. |
| ![27 agent attachments](screenshots/27-agent-attachments.jpg) | Agent composer with an attached `ref-card.png` image chip showing its thumbnail and `spec.txt` text chip showing its size, each with a remove button beside the paperclip picker. |
| ![28 agent sent attachments](screenshots/28-agent-sent-attachments.jpg) | Sent user bubble keeps the prompt and both attachment chips with an Edit action, the demo reply renders its code card with Regenerate beneath it, and the composer is clear. |
| ![29 agent prompt edited](screenshots/29-agent-prompt-edited.jpg) | After inline Edit and Save and resend, the user bubble shows the edited prompt with both attachments preserved, the fresh reply is rendered, and the composer stays ready. |
| ![30 agent multi file reply](screenshots/30-agent-multi-file-reply.jpg) | Agent reply to a separate HTML and CSS prompt renders two complete code cards (`snippets/profile.html` and `snippets/profile.css`) with the Save all 2 files action beneath them. |
| ![31 agent multi file saved](screenshots/31-agent-multi-file-saved.jpg) | After clicking Save all 2 files, both `profile.css` and `profile.html` appear in the explorer and the toast confirms `Saved 2 files`. |
| ![32 agent multi file editor](screenshots/32-agent-multi-file-editor.jpg) | Both saved files open in editor tabs with `profile.css` active showing the full stylesheet, proving the reply filled two complete workspace files. |
| ![33 preview missing css source](screenshots/33-preview-missing-css-source.jpg) | `test/style.css` is open in the CSS editor with Run ready while the sibling `test/page.html` links the missing `logn.css` file. |
| ![34 preview missing css styled](screenshots/34-preview-missing-css-styled.jpg) | Running `test/style.css` opens the linked `test/page.html` preview with the sibling `style.css` applied: centered white rounded card, gray page background, dark input border, and solid dark Sign in button. |
| ![35 agent discuss mode](screenshots/35-agent-discuss-mode.jpg) | Agent composer in Discuss mode with the active Discuss toggle, `Conversation, no file cards` hint, discussion placeholder, a `DISCUSS` chip on the sent prompt, and a plain prose reply that adds no code cards. |
| ![36 agent discuss empty](screenshots/36-agent-discuss-empty.jpg) | Discuss empty state after Clear: `What should we talk through?` heading, workspace discussion copy, `Review the active file`, `Plan before coding`, and `Explain tradeoffs` suggestions, built-in discussion demo note, and the Discuss toggle still active. |
| ![37 run typecheck error](screenshots/37-run-typecheck-error.jpg) | `type-error.ts` fails `tsc --noEmit` before Node runs, with a red clickable `snippets/type-error.ts(1,7)` link in Output, a red editor line marker and issue strip, and no `SHOULD_NOT_RUN` stdout. |
| ![38 run location navigation](screenshots/38-run-location-navigation.jpg) | Clicking the runtime error location from `run-demo.ts` switches the editor to `runtime-error.js`, reveals line 3 with its cursor and inline diagnostics strip, while the Output panel keeps the crash log. |
