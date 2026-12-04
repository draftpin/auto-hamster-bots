import { Frame } from "playwright"
import { dbg } from "../utils.js"
import { DEV } from "../DEV.js"
import { GBotController } from "../GBotController.js"

export async function frameNavigated(this: GBotController, frame: Frame) {
    const { url, Url } = getFrameUrl(frame)
    if (DEV) dbg('Frame navigated:', url)

    const useLocalStorageUrl = this.useLocalStorageUrlFind(url)
    if (useLocalStorageUrl) {
        dbg('Url to use localStorage found:', useLocalStorageUrl)

        const setIframeLocalStorage = async () => {
            // dbg(this)
            const frame = await this.getNewIframeSafe()
            if (!frame) return
            dbg('Iframe found. Setting localStorage')
            await this.setLocalStorage(frame)
            setTimeout(setIframeLocalStorage, 5000)
        }
        setIframeLocalStorage()
    }
    const toSubScribeUrl = this.toSubScribeUrlFind(url)
    if (toSubScribeUrl) {
        dbg('Url to subscribe found:', toSubScribeUrl)
        // page.evaluate(() => dbg(gBot))
        // page.evaluate(() => window.dbg(window.gBot))
        this.page.evaluate(() => window.gBot.tgAutoSubScribe())
    }
    if (!this.isAcceptedUrl(url)) return

    // if (DEV) dbg('Url accepted:', isAcceptedUrl(data))
    // dbg('Frame navigated:', data.url())

    // .or(data.locator('[id^=close]'))
    try {
        await frame.locator('[class^=_close]').or(frame.locator('[class^=close_]')).first().click({ timeout: 30000 })
        dbg('Autoclosing ads!')
    } catch (e) {
        // dbg('Not ads frame:', data.url())
    }
}

export async function frameDetached(this: GBotController, frame: Frame) {
    const { url, Url } = getFrameUrl(frame)
    if (DEV) dbg('Frame detached:', url)
    // frame.isDetached() === true
}

const getFrameUrl = (frame: Frame) => {
    const url = frame.url()
    const Url = new URL(url)
    return { url, Url }
}