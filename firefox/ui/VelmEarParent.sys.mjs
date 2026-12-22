/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

import { VelmVoice } from "chrome://browser/content/velm/VelmVoice.sys.mjs";
export class VelmEarParent extends JSWindowActorParent {
  receiveMessage({ name, data }) { VelmVoice.from(this.browsingContext.top.embedderElement, name, data); }
}
