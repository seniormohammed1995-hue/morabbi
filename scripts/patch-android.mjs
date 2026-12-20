// Runs in CI after `npx cap add android` (see .github/workflows/build-android.yml).
// The notification plugin asks for SCHEDULE_EXACT_ALARM, which Google Play restricts to alarm and
// calendar apps and Android 14 denies by default. The app schedules inexact alarms only
// (src/platform/native.ts), so the permission is removed from the merged manifest.
import { readFileSync, writeFileSync } from 'node:fs'

const path = 'android/app/src/main/AndroidManifest.xml'
let xml = readFileSync(path, 'utf8')

if (!xml.includes('xmlns:tools='))
  xml = xml.replace('<manifest ', '<manifest xmlns:tools="http://schemas.android.com/tools" ')

const remove = [
  'android.permission.SCHEDULE_EXACT_ALARM',
  'android.permission.USE_EXACT_ALARM',
]
for (const name of remove)
  if (!xml.includes(`"${name}" tools:node="remove"`))
    xml = xml.replace(
      '</manifest>',
      `    <uses-permission android:name="${name}" tools:node="remove" />\n</manifest>`,
    )

writeFileSync(path, xml)
console.log('AndroidManifest.xml: exact-alarm permissions removed')
