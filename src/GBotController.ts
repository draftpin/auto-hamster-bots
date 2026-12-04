import fs from 'node:fs'
import os from 'node:os'
import { EventEmitter } from 'node:events'
import process from 'node:process'
import { Browser, BrowserContext, chromium, devices, Dialog, firefox, FrameLocator, Locator, Page, webkit } from "playwright"
import { myUsers } from "../config/users.js"
import { gBots } from "./gBots.js"
import { dbg, err, getScriptRoot, log, str2arr, waitMs, wrn } from "./utils.js"
import { IPlayBot, IUserConfig } from "./interfaces.js"
import { bypassCSP, emitMobile, rightClickEnabler } from "./page/bypass.js"
import { DEV } from "./DEV.js"
import { ApiService } from './http.js'
import { expect } from 'playwright/test'
import { PopupHandler } from './page/popup.js'
import { frameDetached, frameNavigated } from './page/framenavigated.js'

const test = new EventEmitter
test.on('test', () => {})

export class GBotController extends EventEmitter {
  public users: string[] = []
  public bots: string[] = []
  public mode: string[] = []

  public defUserConfig: IUserConfig = {
    userName: 'generic',
    includeBots: [],
    excludeBots: []
  }
  public userConfig: IUserConfig = this.defUserConfig
  public bot!: IPlayBot
  public apiService = new ApiService()
  public browser!: Browser | null
  public context!: BrowserContext
  public page!: Page
  public frame!: FrameLocator | null
  public parent: Page | FrameLocator = this.page
  public state: 'OpenBot' | 'OpenBotFailed' | 'InBot' = 'OpenBot'
  public inputText: string = ''

  private scriptRoot = getScriptRoot()
  // private pageLocatorHanlder: any

  constructor(args: string[][]) {
    super()
    
    const [ argUsers, argBots, argMode ] = args.map(a => a[0]?.length > 1 ? a : undefined)
    dbg ('Mode:', argMode)
    
    let groups = argUsers ? argUsers : str2arr(process.env.GBOT_USE_GROUPS, { delimiter: ',', trim: true })
    // if (groups.length) dbg('Checking groups:', groups)

    const usersByGroup = Object.entries(myUsers)
    .filter(([, userConfig]: [string, Partial<IUserConfig>]) => 
      (!groups?.length && !userConfig.group)
      || groups?.find(g => userConfig.group?.includes(g)))
    .map(([userName]) => userName)

    if (usersByGroup.length) {
      dbg(`Found ${usersByGroup.length} users from groups:`, groups)
      this.users = usersByGroup
    } else if (argUsers) {
      this.users = argUsers
    }

    this.bots = argBots || Object.entries(gBots)
      .filter(([, botsConfig]) =>
        !botsConfig.optional)
      .map(([botName]) => botName)
    if (!argBots) this.mode.push('allBots')
    if (argMode) this.mode = this.mode.concat(argMode)
    this.mode = this.mode.map(mode => mode.toLowerCase())
    // this.answers = new BotAnswers()
  }

  get confirmLocator () {
    return this.page.getByRole('button', { name: 'Confirm', exact: true })
      .or(this.page.getByRole('button', { name: 'Launch', exact: true }))
  }

  setUserConfig(userName: string, userConfig: IUserConfig) {
    return this.userConfig = Object.assign({}, this.defUserConfig, { userName }, typeof userConfig === 'object' ? userConfig : {})
  }

  async getBotAnswers(project = '', question = '') {
    return await this.apiService.getAnswers(project, question)
  }

  async waitForIframe({ maxTries = 30, timeout = 1000 } = {}) {
    for (let tries = 1; tries <= maxTries; tries++) {
      if (DEV) dbg(`#${tries} Waiting iframe...`)
      const iframe = await this.getNewIframeSafe({ timeout })
      if (DEV) dbg('Iframe found:', !!iframe)
      if (iframe) return iframe
    }
    return null
  }

  async getNewIframeSafe({ timeout = 500 } = {}) {
    // let frame: FrameLocator | null = null
    try {
      return await this.getNewIframe({ timeout })
    } catch (e) {
      // dbg(e)
      // this.frame = null
    }
    return null
  }

  async getNewIframe({ timeout = 30000 } = {}) {
    if (!this.browser || !this.page) return null
    const { page } = this
    const frameLocator = page.frameLocator('iframe').last()
    const waitPromise = expect(frameLocator.owner()).toBeVisible
    try {
      // dbg('getting iframe, fast:', fast)
      // const result = await frameLocator.owner().waitFor({ state: 'visible', timeout: 500 }) 
      const result = await waitPromise({ timeout })
      if (DEV) {
        dbg('result:', result)
        // dbg('Controller frame:', controller.frame)
        // dbg('New frame locator:', frameLocator)
      }  
    } catch (e) {
      // Recheck in case of bug
      // wrn ('Fast retry after playwright not found iframe...') //, e instanceof Error ? e.message : e)
      await waitPromise({ timeout: 500 })
    }
  
    // if (controller.frame === frameLocator) return false
    return frameLocator
  }

  async closePages() {
    if (!this.browser) return true
    for (const context of this.browser.contexts()) {
      for (const page of context.pages()) {
        // dbg('Stopping page:', page.url())
        // await page.close({ runBeforeUnload: true })
        dbg('Stopping page:', page.url())
        await page.close()
      }
    }
  }

  async #closeBrowser() {
    if (!this.browser) return true
    await this.closePages()
    for (const context of this.browser.contexts()) {
      dbg('Stopping context')
      await context.close()
    }
    dbg('Stopping browser')
    await this.browser.close()
    return true
  }

  async getStartBodyText(parent: FrameLocator | Page) {
    return (await parent.locator('body').innerText()).trim().slice(0, 30).replaceAll('\n', ' ').trim().split(' ').slice(0, 5).join(' ')
  }

  async pageLoaded({ timeout = 30000, checkText = true } = {}) {
    for (let tries = 1; tries <= timeout / 1000; tries++) {
      const content = checkText ? await this.getStartBodyText(this.page) : await this.page.content()
      const contentTrimmed = content.slice(0, 100).replaceAll('\n', ' ').trim()
      if (contentTrimmed.length > 0 && !['Updating...', 'UPDATE'].some(check => contentTrimmed.includes(check))) {
        dbg('Page loaded:', contentTrimmed)
        return true
      }
      await waitMs(1000)
    }
    return false
  }

  async stopBrowser({ timeout = 30000 } = {}) { 
    const osName = os.platform()
    dbg ('OS name:', osName) 
    const browserRealStop = await Promise.any([
      osName === 'win32' ? this.#closeBrowser() : this.closePages(),
      waitMs(timeout)
    ])
    this.browser = null
    dbg('Browser closed:', browserRealStop === timeout ? 'timeout' : 'YES')
  }

  async stopBot({ restartBrowser = false } = {}) {
    for (let tries = 1; tries <= 3; tries++) {
      try {
        // dbg(`#${tries} Закрываем бота`)
        dbg(`#${tries} Закрываем бота`)
        this.state = restartBrowser ? 'OpenBotFailed' : 'OpenBot'
        if (restartBrowser) {
          dbg('Closing browser')
          await this.stopBrowser()
          throw new Error('Target page, context or browser has been closed', { cause: '_INITIATE_BROWSER_RESTART'})
        } else {
          await this.page.reload({ waitUntil: 'domcontentloaded' })
          /*
          if (this.page.url().includes('/a/'))
            await this.page.goto('https://web.telegram.org/k/')
          else
            await this.page.goto('https://web.telegram.org/a/')  
          await this.page.goto('https://google.com')
          */  
          await this.pageLoaded()
        }
        // break
      } catch (e) {
        if (e instanceof Error) {
          if (e.message === 'Target page, context or browser has been closed') {
            // await startTelegram(userConfig)
            await this.startTelegram()
          }
        }
      }
      
      this.frame = await this.getNewIframeSafe()

      if (!this.frame) {
        dbg('Iframe closed')
        break
      }
      dbg('Iframe is still here...')

    }
  }

  async startBrowser() {
    // const userAgent = 'Mozilla/5.0 (iPhone; CPU iPhone OS 13_2_3 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/13.0.3 Mobile/15E148 Safari/604.1'
    // const userAgent = getRandomiOSUserAgent()
  
    // Launch the browser and open a new blank page
    const { proxy } = this.userConfig
    const startParams = { headless: DEV ? false : true }
    if (proxy) {
      dbg('Использую прокси:', proxy)
      const [ protocol, host, port, proxyUser, proxyPass ] = proxy.split(':')
      Object.assign(startParams, {
        proxy: {
          server: [ protocol, host, port ].join(':'),
          username: proxyUser,
          password: proxyPass
        }
      })
    }
    // const browser = await chromium.launch( startParams )

    function getProxy(mode: string[]) {
      const proxyMode = mode.find(m => m.includes('browser:'))
    }
  
    function getBrowser(mode: string[]) {
      const browsers = [ chromium, firefox, webkit ]
      const browserMode = mode.find(m => m.includes('browser:'))
      const defaultBrowser = chromium
      if (browserMode) {
        const useBrowserName = browserMode.split(':')[1]
        // const browser = browsers[eval(useBrowserName)]
        switch (useBrowserName) {
          case 'firefox': return firefox
          case 'webkit': return webkit
          default: return defaultBrowser
        }
      }
      // return webkit
      return defaultBrowser
      // return firefox
      const randomIndex = Math.floor(Math.random() * browsers.length);
      return browsers[randomIndex]
    }
    function getRandomLocation() {
      // return { longitude: 41.890221, latitude: 12.492348 }
      const geoLocation = { longitude: Math.random() * 180 - 90, latitude: Math.random() * 180 - 90 }
      dbg('Using random location:', geoLocation)
      return geoLocation
    }
  
    function getRandomViewPortSize() {
      return {
        width: 1080 + Math.random(), 
        height: 700 + Math.random(),  
      }
    }
    function getMobileDevice(userConfig: IUserConfig) {
      // const mobileDevices = [ 'iPhone 11', 'Google Pixel 5', 'iPhone XR', 'iPad Pro 11' ]
      function getRandomMobileDevice() {
        const mobileDevices = Object.entries(devices).filter(deviceInfo => deviceInfo[1].isMobile).map(deviceInfo => deviceInfo[0])
        const id = Math.floor(Math.random() * mobileDevices.length)
        return mobileDevices[id]
      }

      let { deviceName } = userConfig

      if (!deviceName || !devices[deviceName]) {
        if (deviceName) wrn('Not valid device:', deviceName)
        deviceName = getRandomMobileDevice()
        userConfig.deviceName = deviceName
      }
      const device = devices[deviceName]
      dbg('Using mobile device:', deviceName)
      if (DEV) dbg(device)
      
      if (DEV) {
        if (device.viewport.height > 800 || device.viewport.height < 600) {
          device.viewport.height = 700 + Math.floor(Math.random() * 25)
        }
        // Headed Chromium sizes cross-origin mini-app iframes at ~1/deviceScaleFactor
        // of the frame (app drawn in a small top-left box), so keep DPR at 1 in DEV
        if (device.deviceScaleFactor !== 1) {
          dbg(`DEV: deviceScaleFactor ${device.deviceScaleFactor} -> 1`)
          device.deviceScaleFactor = 1
        }
      }
      
      return device
    }
  
    const useBrowser = getBrowser(this.mode)
    this.browser = await useBrowser.launch( startParams )

    // const context = await browser.newContext({
    //   userAgent
    // })
    // const browser = await chromium.launch( { headless: true } )
    // const page = await browser.newPage({
    //   ...iPhone,
      // userAgent
    // })
  
    /*
    const context = await browser.newContext({
      userAgent,
      // userAgent,
      geolocation: getRandomLocation(),
      permissions: ['geolocation'],
      // userAgent,
      bypassCSP: true,
      hasTouch: true,
      // isMobile: true
    })
      */
    
  
    // let context
    const mobileMode = !this.mode.includes('nomobile')

    if (!mobileMode) {
      dbg('Mobile mode disabled')
      this.context = await this.browser!.newContext({ 
        bypassCSP: true 
      })
    } else {
      const browserOptions = {
        ...getMobileDevice(this.userConfig),
        geolocation: getRandomLocation(),
        permissions: ['geolocation'],
        // userAgent,
        bypassCSP: true,
      }
      if (useBrowser === firefox) browserOptions.isMobile = false
      this.context = await this.browser.newContext(browserOptions)
      // if () 
      
      // const context = await browser.newContext()
          
      await this.context.unrouteAll()  
      await bypassCSP(this.context)
    }

    
    /*
    await page.setViewportSize ({
      ...getRandomViewPortSize()
      // height: 600, 
      // hasTouch: true,
      // isMobile: true
    })
    */  
  
    // await page.setUserAgent(userAgent)
    const userScript = this.scriptRoot + '/src/injected.js'
    // const userScript = '/injected.js'
    dbg('Script root:', this.scriptRoot)
    dbg('Preparing user script:', userScript)
    await this.context.addInitScript({
      path: userScript
      // content: await this.apiService.getUserScript()
    })

    dbg('Emitting mobile mode')
    if (mobileMode) await this.context.addInitScript(emitMobile, this.userConfig.deviceName)
    // dbg('Enabling right click')
    if (DEV) await this.context.addInitScript(rightClickEnabler)
    // await context.exposeFunction('touchTap', touchTap)
    return await this.startPage()
  }


  isAcceptedUrl = (url: string) =>
      ![ '127.0.0.1', 'telegram.org',
        'yandex', 'google', 'analytics', 'securepay', 
        '.atf', '.otf', '.jp', '.gif', '.png', '.svg', '.mp4', '.webp' ]
      .find(host => url.includes(host)) // && r.url().endsWith('.js')

  useLocalStorageUrlFind = (url: string) => 
      [ 'tgapp.herewallet.app' ]
      .find(host => url.includes(host))
  toSubScribeUrlFind = (url: string) => 
      [ '#@airmin_dog' ]
      .find(host => url.includes(host))    


  async startPage() {
    dbg('Creating new page')
    const page = await this.context.newPage()

    dbg('Opened new page')

    // context.on('page', (newPage: Page) => {
    //  dbg('New PAGE?', newPage.url())
    // })
    const popupHandler = new PopupHandler(page)
    page.on('popup', popupHandler.handlePopup)
    this.context.on('page', popupHandler.handlePage)
    this.context.on('dialog', async (newDialog: Dialog) => { 
      dbg('New dialog detected:')
      dbg(newDialog.message())
    })
          
    page.on('console', msg => { 
      const text = msg.text()
      const pos = text.indexOf('[GBOT]')
      if (pos > 0) log(text.slice(pos).replace(/color: [a-z]+/g, '').replaceAll('%c', '')) 
      if (msg.type() === 'error') {
        log('Console error:', text)
      }
    })
    page.on('requestfailed', async req => {
      if (!this.isAcceptedUrl(req.url())) return
      // const allHeaders = await req.allHeaders()
      dbg('Failed Request url:', req.url())
      const abortOnUrl = [
        'https://api.bums.bot/miniapps/api/mine/getMineLists',
        'https://api.bums.bot/miniapps/api/mine/upgrade',
      ].find(url => req.url().startsWith(url))
      if (abortOnUrl) {
        dbg(`Bot failed on URL: ${abortOnUrl} - sending abort signal`)
        // this.gThis.emit('botfailed')
        this.emit('botfailed')
      }

      // dbg('Headers:', allHeaders)
    })
    // page.on('frameattached', data => {
    //  dbg('Frame attached:', data.url())
    // })

    page.on('framenavigated', async frame => frameNavigated.call(this, frame))
    // page.on('framedetached', async frame => frameDetached.call(this, frame))
    /*
    page.on('framenavigated', async data => {
      const url = new URL(data.url())
      if (DEV) dbg('Frame navigated:', url.origin + url.pathname)

      const useLocalStorageUrl = this.useLocalStorageUrlFind(data)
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
      const toSubScribeUrl = this.toSubScribeUrlFind(data)
      if (toSubScribeUrl) {
        dbg('Url to subscribe found:', toSubScribeUrl)
        // page.evaluate(() => dbg(gBot))
        // page.evaluate(() => window.dbg(window.gBot))
        page.evaluate(() => window.gBot.tgAutoSubScribe())
      }
      if (!this.isAcceptedUrl(data)) return

      // if (DEV) dbg('Url accepted:', isAcceptedUrl(data))
      // dbg('Frame navigated:', data.url())
      
      // .or(data.locator('[id^=close]'))
      try {
        await data.locator('[class^=_close]').or(data.locator('[class^=close_]')).first().click({ timeout: 30000 })
        dbg('Autoclosing ads!')
      } catch (e) {
        // dbg('Not ads frame:', data.url())
      }
    })
    */
    // page.on('framedetached', data => {
    //   if (!isAcceptedUrl(data)) return
    //   dbg('Frame detached:', data.url())
    // })
    if (DEV) {
      // page.on('console', msg => { dbg('Console:', msg.text()) })
      // page.on('console', msg => { const pos = msg.text().indexOf('[GBOT]'); if (pos > 0) dbg('Console:', msg.text().slice(pos)) })
      /*
      page.on('request', req => {
        if (!isAcceptedUrl(req)) return
        dbg('>>', req.method(), req.url())
        // dbg(req.postData())
      })
      page.on('response', async res => {
        if (!isAcceptedUrl(res)) return
        // const [ allHeaders, body ] = await Promise.all([res.allHeaders(), res.body()])
        
        dbg('<<', res.status(), res.url())
        // dbg(await res.body())
        // dbg('Headers:', allHeaders)
        // dbg('Body:', body.toString())
      })
      */
    }
    dbg('Page created')
    return page
  }
    
  async #setConfirmTrigger(page: Page) {
    dbg('Adding page confirm trigger')
    await page.addLocatorHandler(this.confirmLocator, async (locator: Locator) => {
        dbg('Confirm window detected...')
        try {
          let iframeStarted = !!await this.getNewIframeSafe()
          // try { iframeStarted = !!await this.getNewIframe({ timeout: 500 }) } catch (e) { dbg('No iframe') }
          if (DEV) dbg('state:', this.state, 'this.bot.enterBots:', this.bot.enterBots, '!iframeStarted:', !iframeStarted ? true : false)
          const confirmCondition = this.state.startsWith('OpenBot') || this.bot.enterBots || !iframeStarted
          dbg('Clicking:', confirmCondition ? 'Confirm' : 'Cancel' )
          const confirmButton = confirmCondition ? locator : page.getByRole('button', { name: 'Cancel', exact: true })
          
          while (true) await confirmButton.last().click({ timeout: 2000 })
        } catch (e) {
          if (e instanceof Error) {
            if (!e.message.includes('Timeout')) {
              err('Cant click confirm window:', e)
            }
          }
        }
    })
    dbg('Added page confirm trigger')
  }
  
  // Navigate the page to a URL.
  async startTelegram() {
    this.page = await this.startBrowser()
    await this.#setConfirmTrigger(this.page)
    const { userName } = this.userConfig

    const maxTries = 3
    for (let tries = 1; tries <= maxTries; tries++) {
      try {
        await this.page.goto('https://web.telegram.org/')
      } catch (e) {
        err(`#${tries}/${maxTries} Нет сети / нерабочий прокси:`, e instanceof Error ? e.message : e)
        if (tries === maxTries) {
          throw e
        }
      }
    }

    
    dbg('Логин:', await this.setLocalStorage(this.page, userName, ''))
    // await waitMs(5000)
  }

  async setLocalStorage(parent: Page | FrameLocator = this.page, userName = this.userConfig.userName, userBot = this.bot.name) {
    const parentLocator: Page | Locator = 'evaluate' in parent ? parent as Page : parent.locator(':root')
    let tgAuth: Object
    const addSlash = userBot ? '/' : ''
    if (userName === 'generic') {
      wrn('Generic acc - not authenticated')
      return 
    }
    try {
      const filePath = `${this.scriptRoot}/config/localStorage/${userBot}${addSlash}${userName}.json`
      // const tgAuthInfo = `config/localStorage/${userName}.json`
      dbg('Reading auth file:', filePath)
      tgAuth = JSON.parse(fs.readFileSync(filePath).toString()) as Object
    } catch (e) {
      wrn('Not authenticated')
      wrn(e instanceof Error ? e.message : e)
      throw new Error('_NOT_AUTH_TG', { cause: '_CANT_READ_LOCAL_STORAGE_FILE' })
    }
  
    if (tgAuth) {
      dbg('Injecting localStorage auth')
      await parentLocator.evaluate(tgAuth => {
        Object.entries(tgAuth).forEach(entry => {
          localStorage.setItem(entry[0], typeof entry[1] === 'string' ? entry[1] : JSON.stringify(entry[1]))
        })
      }, tgAuth)
      return true
    } else {
      wrn('Not found tgAuth')
    }    
  }
}
