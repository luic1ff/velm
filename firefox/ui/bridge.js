/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// Every part of the interface is a page of its own inside the browser window. This is how it talks to velm.js there.
window.velm = window.parent.velm.connect(window);
