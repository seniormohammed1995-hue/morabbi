@echo off
rem Sends review\bundle.md to Gemini in one request and writes the answer to review\gemini-review.md.
rem Usage: review\run-gemini.cmd [model]   (default: flash-lite)
cd /d "%~dp0.."
set MODEL=%1
if "%MODEL%"=="" set MODEL=flash-lite
call gemini.cmd -m %MODEL% -p "Answer the review request in the text below. All files are included; do not call any tools." < review\bundle.md > review\gemini-review.md
echo done: %MODEL%
