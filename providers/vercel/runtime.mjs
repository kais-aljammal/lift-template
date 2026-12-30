import * as sdk from '@vercel/blob';
import {blobDb} from './blob.mjs';
import {notificationDb} from './notify-store.mjs';
import {makeRouter} from '../../core/router.mjs';
const route=makeRouter({env:process.env,stateDb:blobDb(sdk),notifyDb:notificationDb(sdk)});
export const handle=req=>route.request(req);
