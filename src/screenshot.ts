import fs from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import dotenv from 'dotenv'
import { GBotController } from "./GBotController.js"
import { dbg, err, getScriptRoot } from "./utils.js"

dbg(dotenv.config({ path: getScriptRoot() + '/.env' }))
export let { SCREENSHOT_DIR } = process.env
if (SCREENSHOT_DIR) {
    SCREENSHOT_DIR = path.resolve(getScriptRoot() + '/' + SCREENSHOT_DIR)
    dbg('Screenshots will be stored:', SCREENSHOT_DIR)
} else {
    dbg('Screenshots not enabled. Set SCREENSHOT_DIR as env to enable')
}

function formatScreenName(screenName: string) {
    return screenName.slice(0,15).replace(/[^a-z0-9_]/gi, '_').replace(/[_]+/gi, '_')
}

export async function takeScreenshot(controller: GBotController, screenName = '') {
    if (!SCREENSHOT_DIR) {
       return
    }

    const myBotName = controller.bot.name
    const myUserName = controller.userConfig.userName
    let screenPath = `${SCREENSHOT_DIR}/${myUserName}_${myBotName}_${formatScreenName(screenName)}_[NUM].jpg`
    for (let i = 1; i < 100; i++) {
        const tryPath = screenPath.replace('[NUM]', i + '')
        if (!fs.existsSync(tryPath)) {
            screenPath = tryPath
            break
        }
    }
    // screenPath = path.resolve(screenPath)
    dbg('Saving screenshot to:', screenPath)
    try {
        return await controller.page.screenshot({ path: screenPath, type: 'jpeg', fullPage: true, timeout: 5000 })
    } catch (e) {
        err('Failed to save screenshot:')
        err(e)
    }
}
