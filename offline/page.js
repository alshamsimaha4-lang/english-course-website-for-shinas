/* Puts the parts of the file together. Used by the build and by the teacher copy. */
globalThis.levelOnePage = ({ css, page, app, course, teacher }) => {
  const end = "</" + "script>";
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow">
<title>Level One English${teacher ? " (teacher)" : ""}</title><style id="css">${css}</style></head><body>
<div id="root"><main class="wrap"><h1>Level One English</h1><p><strong>Open this file in a browser.</strong> On Teams, press Download first. Then open the file with Chrome or Edge.</p></main></div>
<script id="course" type="application/json" data-teacher="${teacher ? "yes" : "no"}">${course.replace(/</g, "\\u003c")}${end}
<script id="page">${page}${end}
<script id="app">${app}${end}
</body></html>`;
};
