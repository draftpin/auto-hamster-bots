import { Page } from "playwright"
import { DEV } from "../DEV.js"
import { IStringKeyBoolean } from "../interfaces.js"
import { dbg, waitMs, err } from "../utils.js"

export class PopupHandler {
    private readonly exceptionHosts = [ 'web.telegram.org', 't.me/wallet' ]
    private readonly adsWaitClose = [ 'adly.network' ]
    private readonly taskUrls: Record<string, boolean> = { 
        'paws.community': true 
    }
    private readonly newPageQuestsHandler: IStringKeyBoolean = {}
    private page: Page = null as unknown as Page
    constructor(page: Page) {
        this.page = page
    }

    public handlePage = async (newPage: Page) => await this.handlePagePopup(newPage, { type: 'page'})
    public handlePopup = async (newPage: Page) => await this.handlePagePopup(newPage, { type: 'popup'})
    async handlePagePopup(newPage: Page, { type = 'page' } = {}) {
      const url = newPage.url()
      if (DEV) dbg(`New ${type.toUpperCase()} detected:`, url)
      if (url?.trim().length < 5) {
        dbg('Popup: Bad URL found. Autoclosing in 10 secs...')
        await waitMs(10 * 1000)
        return await newPage.close()
      }
      const Url = new URL(url)
      const onlyURL = Url.origin + Url.pathname

      if (!url.startsWith('http') && !url.includes('error:')) { dbg('Popup: Non http / error. Ignored'); return }
      
      if (this.adsWaitClose.find(adsURL => Url.host.includes(adsURL))) { dbg('Popup: Ads to wait 10 seconds before close'); await waitMs(10000) }
      if (this.exceptionHosts.find(exceptionHosts => onlyURL.includes(exceptionHosts))) { dbg('Popup: In exception list. Ignored'); return }


      const urlPart = Object.keys(this.taskUrls).find(tUrl => url.includes(tUrl))
      if (urlPart && this.taskUrls.urlPart) return await this.#doQuest(newPage, urlPart)
      
      if (DEV) dbg(`Autoclosing new ${type.toUpperCase()}...`, newPage.url())
      await newPage.close()
    }

    async #doQuest(newPage: Page, urlPart: keyof typeof this.taskUrls) {
        if (DEV) dbg('Popup: Quests page handler:', urlPart)
        if (this.newPageQuestsHandler[urlPart]) return dbg('Url is already handled:', this.newPageQuestsHandler)

        switch (urlPart) {
            case 'paws.community':
                this.newPageQuestsHandler[urlPart] = true
                dbg('PAWS Script: Checking localstorage')
                await newPage.evaluate(() => {
                    if (!localStorage.isPWAInstalled) {
                    localStorage.isPWAInstalled = 'true'
                    // location.reload()
                    }
                })
                // await page.goto('https://paws.community/app?tab=claim')
                try {
                    await newPage.locator('.hat-con').waitFor({ state: 'visible' })
                    await waitMs(2000)
                    const selector = '.burger-btn'
                    dbg('Checking selector:', selector)
                    await newPage.locator(selector).first().click({ timeout: 30000 })
                    dbg('Clicked on:', selector)
                } catch (e) {
                    err(e)
                }
                try {
                    const selector = 'Pre-Market'
                    dbg('Checking selector:', selector)
                    await newPage.getByText(selector).first().click()
                    // await newPage.locator('.claim-tab-con .logo-con').click()
                    dbg('Click on:', selector)
                } catch (e) {
                    err(e)
                }
                delete this.newPageQuestsHandler[urlPart]
                break

            default: 
                err('Unknown quests page handler:', urlPart)
        }
    }
}