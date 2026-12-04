import process from 'node:process'
import { Frame, FrameLocator, Locator, Page } from 'playwright'
import { dbg, log, err, wrn, waitMs, getHostName, gBot, capitalize, price2num, tme2web, tme2weba } from './utils.js'
// import { bypassCSP, emitIphone, rightClickEnabler,  getRandomiOSUserAgent, waitForDOMToSettle, emitIphoneOld } from './dom.js'
import { gBots, gDef } from './gBots.js'
import { myUsers } from '../config/users.js'
import { expect } from 'playwright/test'
import { GBotController } from './GBotController.js'
import { DEV } from './DEV.js'
import { IBotTask, TClaimButton, IBotClaimOpts, IUserConfig, IBotClickOpts, IBotAnswers } from './interfaces.js'
import { takeScreenshot } from './screenshot.js'

/*
console.clear()
const tokens = {}
for (let i = 0; i < localStorage.length; i++) {
  tokens[localStorage.key(i)] = localStorage.getItem(localStorage.key(i))
}
console.log(tokens)
copy(tokens)
*/

interface IGameStats {
  successBots: string[]
  triedBots: string[]
  error: string | null
}

async function stateBackFrame(parent: Page | FrameLocator) {
  dbg('Frame history back')
  await parent.locator(':root').evaluate(() => history.back())
}

async function evaluateWithTimeout(controller: GBotController, locator: Locator, evaluateFunc: Function, 
  { 
    evaluateArgs = null, 
    timeout = 5000 
  }: {
    evaluateArgs?: Object | null
    timeout?: number
  } = {}
  ) {
  dbg ('Запускаем evaluate с параметрами:', { evaluateFunc: evaluateFunc.toString().slice(0, 60) + '...', evaluateArgs, timeout })
  const evaluatePromises = [
    locator.evaluate(evaluateFunc as any, Object.assign(evaluateArgs || {}, timeout))
    // locator.evaluate(evaluateFunc as any, { test: 'test' })
  ]

  const autoTimeout = timeout || 5 * 60 * 1000
  let autoTimeoutTimer: NodeJS.Timeout

  evaluatePromises.push(new Promise(res => {
    controller.on('botfailed', () => {
      dbg('Bot failed. Aborting all actions')
      res(true)
    })
  }))

  if (autoTimeout) {
    dbg('Активирован автоматический таймаут через:', autoTimeout)
    evaluatePromises.push(new Promise(res => { 
      autoTimeoutTimer = setTimeout(() => {
        dbg('evaluateTimeout after:', autoTimeout, evaluateFunc.toString().slice(0, 30))
        res(true)
      }, autoTimeout)
      // const checkRoutine = setInterval(() => { if (!autoTimeoutTimer) { dbg('evaluate done'); clearInterval(checkRoutine); res(true)} } , 1000)
    }))
    // evaluatePromises.push(waitMs(evaluateTimeout))
  }
  const listener = controller.listeners('botfailed')[controller.listeners('botfailed').length-1]
  const result = await Promise.any(evaluatePromises)
  // dbg('autoTimeoutTimer BEFORE: ', autoTimeoutTimer)
  if (autoTimeoutTimer) {
    clearTimeout(autoTimeoutTimer)
    // autoTimeoutTimer = null
  }
  // abortController.abort()
  // controller.removeEventListener('botfailed')
  controller.off('botfailed', listener)
  // off('botfailed')


  return result
}

// async function playTGUser(userConfig: IUserConfig, bots: string[] = Object.keys(gBots), mode = [ 'all' ]) {
async function playTGUser(controller: GBotController) {
  const { userConfig } = controller
  const { userName = 'generic' } = userConfig
  
  dbg('Играем за юзера:', userName)
  // dbg(controller.mode, 'browserClose:', controller.mode.includes('closebrowser'))
  gBot.logPrefix = `${capitalize(userName)}`
  /*
  await page.reload({ timeout: 60_000 })
  await page.addLocatorHandler(page.locator('.popup-buttons button'), async locator => {
    dbg('locator triggered')
    await locator.click()
  })
  */
  let gameStats: IGameStats
  await controller.startTelegram()
  if (userName === 'generic') return
  // await playBots(page, userName, [ 'TapSwap' ])
  // await playBots(page, userName, [ 'ZAVOD' ])
  // await playBots(page, userName, [ 'Жёлтый YesCoin' ])
  // await playBots(page, userName, [ 'ZAVOD', 'Жёлтый YesCoin' ])
  // gameStats = await playBots(page, userName, [ 'W-Coin' ])
  

  // gameStats = await playBots(page, userConfig, bots, mode)
  gameStats = await playBots(controller)
  // if (!DEV || controller.mode.includes('stopbrowser') || controller.mode.includes('closebrowser')) {
  if (!DEV || controller.mode.includes('stopbrowser') || controller.mode.includes('closebrowser')) {
    dbg('Closing browser')
    /*
    const browserStopResult = await Promise.any([
      controller.stopBrowser(),
      waitMs(30000)
    ])
    */
    await controller.stopBrowser({ timeout: 30000 })
    // await controller.stopBrowser()
    // dbg('Browser stop result:', browserStopResult === 30000 ? 'Timeout' : 'STOPPED')
  }
  return gameStats
}

function pupSelector2playFunc(parent: Page | FrameLocator, selector: string | Locator, { role = 'button', exact = false } = {}) {
  // ::-p-text(TapSwap)
  if (typeof selector === 'object') return selector

  const matches = selector.match(/(.*)::-p-text\((.*)\)/)
  if (!matches) return parent.locator(selector)
  // dbg('Преобразуем селектор', selector, matches)
  const [ , newSelector, text ] = matches
  // if (getOnlyText) return text
  if (newSelector) return parent.getByRole(role as 'button' | 'link').getByText(text, { exact })
  return parent.getByText(text, { exact })
}

function printStats(stats: IGameStats) {
  if (!stats) return
  const { successBots, triedBots, error } = stats
  if (!error) {
    dbg('Все задания выполнены')
  } else {
    err('Критическая ошибка:', error)
  }
  dbg('Сыграно успешно:', successBots)
  dbg('Не сыграно:', triedBots.filter(tried => !successBots.includes(tried)))
}

// async function playBots(page: Page, userConfig: IUserConfig, bots: string[] = Object.keys(gBots), mode = [ 'all' ]) {
async function playBots(controller: GBotController) {
  // const stats = await getPlayBotsResult(page, userConfig, bots)

  const stats = await getPlayBotsResult(controller)
  printStats(stats)
  return stats
}

async function loginTelegramForm(page: Page) {
  try {
    await page.waitForLoadState('domcontentloaded', { timeout: 10000 })
    const result = await page.locator('[id^=auth]').first().isVisible()
    dbg('Checking telegram not auth:', result, 'page.url:', page.url())
    // dbg('Body innerText:', await page.locator('body').innerText())
    return result
  } catch (e) {
    wrn ('Failed to check telegram login form:', e)
    return false
  }
  
  /*
  try {
    dbg('Checking telegram not auth')
    await expect(page.locator('[id^=auth]')).toBeVisible()
  } catch (e) {
    wrn(e)
    return true
  }
  return false
  */
}

// async function getPlayBotsResult(page: Page, userConfig: IUserConfig, bots: string[] = Object.keys(gBots), mode = [ 'all' ]) {
async function getPlayBotsResult(controller: GBotController) {
  const { userConfig, bots } = controller
  const { userName } = userConfig

  if (!userName) return { successBots: [], triedBots: [], error: `Bad userName: ${userName}` }
  
  let userBots = bots
  if (controller.mode.includes('allbots')) {
    userBots = controller.userConfig.includeBots!.concat(bots)
    if (controller.userConfig.excludeBots?.length) {
      userBots = userBots.filter(botName => !controller.userConfig.excludeBots!.includes(botName))
    }
  }

  // dbg('Боты в конфиге:', bots)
  dbg('Боты юзера:', userBots)
  let error = null
  let successBots: string[] = [], triedBots: string[] = []
  for (const myBotName of userBots) {
    if (!myBotName) { wrn('Bad botName:', myBotName); continue }
    let bot = gBots[myBotName] || gBots[capitalize(myBotName)] || gBots[myBotName.toLowerCase()]
    if (!bot) {
      const realBotName = myBotName.length > 2 ? Object.keys(gBots).find(key => key.toLowerCase().includes(myBotName.toLowerCase())) : ''
      if (realBotName) bot = gBots[realBotName]
      else {
        wrn('Бот не найден:', myBotName)
        continue
      }
    }
    for (let tries = 1; tries <= (bot.tgStartTries || 3); tries++) {
      try {
        // await cleanOpenedLocators(page)
        if (tries === 1) {
          triedBots.push(myBotName)
        }
        dbg(`#${tries} Инициируем бота`, myBotName)
        gBot.logPrefix = `${capitalize(userName)}-${myBotName}`

        gBotController.bot = bot
        controller.state = 'OpenBot'
        await openBotChat(controller)
        // if (DEV) throw new Error('_NOT_LOADED', { cause: '_TEST_BROWSER_RESTART'})

        if (await playBot(controller)) {
          // if (controller.mode.includes('allbots')) {
          if (userBots.length > 1) {
            await controller.stopBot({ restartBrowser: false })
          }
        }

        successBots.push(myBotName)
        break
      } catch (e) {
        err(e)
        let restartBrowser = false, stopTry = false
        dbg('Хендлим ошибку открытия бота:', e)

        if (e instanceof Error) {
          await controller.pageLoaded()
          if (await loginTelegramForm(controller.page)) e.message = '_NOT_AUTH_TG'
          // if (!await takeScreenshot(controller, e.message)) restartBrowser = true

          switch (e.message) {
            case '_NOT_AUTH_TG': return { successBots, triedBots, error: 'Разлогинило в Телеграмме! Завершаем работу' }
            case '_NOT_VALID_BOT': stopTry = true; break
            case '_NOT_LOADED': if (e.cause === '_BOT_STUCK_IN_LOAD_SCREEN') break
            default: restartBrowser = false
          }
        }

        if (stopTry) {
          wrn('Бот не доступен / не запускался у юзера. Пропускаем')
          break
        }
        await controller.stopBot({ restartBrowser })
      }  
    }
  }
  return { successBots, triedBots, error }
}

async function checkBot(page: Page) {
  const { blueButtonPlayAndMenuSelector, blueButtonPlayAndMenuSelectorA } = gDef
  const firstStartBotButton = page.getByRole('button', { name: 'START', exact: true }).last()
  const kMode = page.url().includes('/k/')

  const waitTimeout = 30000
  try {
    
    if (kMode) {
      dbg('Проверяем бота:', blueButtonPlayAndMenuSelector)
      await page.locator(blueButtonPlayAndMenuSelector).last().waitFor( { state: 'visible', timeout: waitTimeout })
      await expect(firstStartBotButton).toBeHidden()  
    } else {
      dbg('Проверяем бота:', blueButtonPlayAndMenuSelectorA)
      await page.locator('#message-input-text').last().waitFor({ timeout: waitTimeout })
      dbg('Поле ввода текста найдено...')
      await page.locator(blueButtonPlayAndMenuSelectorA).last().waitFor({ timeout: waitTimeout })
      dbg('Синяя кнопка найдена...')
      await expect(page.locator(blueButtonPlayAndMenuSelectorA).last()).toBeVisible( { timeout: waitTimeout })      
    }
  } catch (e) {
    if (DEV) {
      dbg(e)
      const querySelector = await page.evaluate((blueButtonPlayAndMenuSelector) => document.querySelector(blueButtonPlayAndMenuSelector), blueButtonPlayAndMenuSelector)
      dbg('Элемент виден querySelector:', querySelector)
      const reCheckLocator = await page.locator(blueButtonPlayAndMenuSelector).allInnerTexts()
      dbg('Элемент виден locator:', reCheckLocator)

    }
    dbg('Элемент чата с ботом не найден. URL:', page.url())
    if (await firstStartBotButton.isVisible()) {
      throw new Error('_NOT_VALID_BOT')
    }
    dbg('Синяя кнопка меню / запуска НЕ найдена')
    
    // if (DEV) dbg('[DEV] Ждём 100 секунд'); await waitMs(100000)
    throw new Error('_NOT_LOADED')
  }
  return true
}

function getBotLink(controller: GBotController, botHashLink: string = '') {
  let { tgLink, tgALink, tgRefLink } = controller.bot
  if (tgRefLink) return tgALink ? tme2weba(tgRefLink) : tme2web(tgRefLink)
  if (tgALink) return `https://web.telegram.org/a/${tgALink}`
  botHashLink = botHashLink || (Array.isArray(tgLink) ? tgLink[0] : tgLink)
  return `https://web.telegram.org/k/${botHashLink}`
}

async function openBotChat(controller: GBotController) {
  const { bot, page } = controller
  if (!page) throw new Error('Critical error: No page loaded!')

  let { tgLink, tgALink, tgRefLink } = bot
  if (!Array.isArray(tgLink)) tgLink = [ tgLink ]
  if (tgLink.length > 1) dbg('Страницы бота:', tgLink)
  
  let error = null
  const defErrorCause = '_CANT_OPEN_CHAT'
  for (let botHashLink of tgLink) {
    try {
      for (let tries = 1; tries <= 3; tries++) {
        try {
          // await page.goto('https://web.telegram.org/404')
          // await waitMs(10000)

          const link = getBotLink(controller, botHashLink)
          // const kMode = link.includes('/k/')
          // if (kMode) {
            // https://web.telegram.org/k/#@Mdaowalletbot
          //  await page.goto('https://example.com')
          //  await waitMs(5 * 60 * 1000)
          //  await page.goto('https://web.telegram.org/a/', { waitUntil: 'domcontentloaded' })
          //  await page.locator('.ListItem').last().waitFor()
          // }
          // else {
          //  await page.goto('https://web.telegram.org/k/', { waitUntil: 'domcontentloaded' })
          //  await page.locator('.row').last().waitFor()
          // }
          
          // dbg('Page loaded... waiting')
          // await waitMs(5 * 60 * 1000)
          dbg('Переходим на страницу:', botHashLink, tgRefLink || '')
          if (DEV) dbg(link)
          // await page.goto(link, { waitUntil: tgALink ? 'networkidle' : 'domcontentloaded'})
          // await page.goto(link, { waitUntil: 'networkidle' })
          /*
          if (kMode) {
            await page.goto(link, { waitUntil: 'domcontentloaded' })
            await page.reload()  
          }
          */
          await page.goto(link, { waitUntil: 'domcontentloaded' })
          await page.goto('https://google.com', { waitUntil: 'domcontentloaded' })
          await page.goto(link, { waitUntil: 'domcontentloaded' })
          await controller.pageLoaded()
          break
        } catch (e) {
          wrn(e)
          wrn(`Попытка #${tries}. Не получилось открыть страницу бота!`)
          // await takeScreenshot(controller)
        }
      }

      // dbg('Ожидаем DOM')
      // await waitForDOMToSettle(page)
      // dbg('Ждём 5 секунд')
      // await waitMs(5000)

      if (!tgRefLink) await checkBot(page)
      dbg('Бот открыт')
      return true
    } catch (e) {
      if (e instanceof Error && !e.cause) e.cause = defErrorCause
      // if (await loginTelegramForm(controller.page)) 
      error = e // Required for _NOT_VALID_BOT
      err(e)
      err('Не удалось открыть чат с ботом')
      await controller.stopBot({ restartBrowser: false })
    }
  }
  throw error || new Error('_NOT_LOADED', { cause: defErrorCause })
}


async function getBalance(parent: FrameLocator | Page, balanceElem: string | undefined, { timeout = 2000 } = {}) {
  let balanceText = '???', balanceNum = -1
  if (balanceElem) {
    try {
      balanceText = (await parent.locator(balanceElem).first().innerText({ timeout: 2000 })).replaceAll('\n', ' ')
      balanceNum = price2num(balanceText) || balanceNum
    } catch (e) {
      if (e instanceof Error) balanceText = e.message
    }  
  }
  return { balanceText, balanceNum }
}

async function playBot(controller: GBotController) {
  const { page } = controller
  if (!page) throw new Error('Critical Error: No page loaded!', { cause: 'playBot' })
  let { claimButton } = controller.bot
  if (claimButton && !Array.isArray(claimButton)) claimButton = [ claimButton ]

  const { startElem, balanceElem, minerElem,
    actionsDelay,
    badText,
    startDelay,
    screenShot,
    closePopup,
    closeModal,
    removeElems,
    tasks,
	  evaluate,
    evaluateTimeout,
    evaluateArgs
    } = controller.bot
  
  if (DEV) dbg('Таски:', Object.keys(controller.bot))
  dbg('Запускаем фрейм')

  const frame = await startBot(controller)
  if (!frame) throw new Error('_NOT_LOADED', { cause: '_NO_CONFIRM_DIALOG' })
  
  dbg('Найден фрейм...')
  controller.frame = frame
  controller.state = 'InBot'

  let claimAsStartElem = (claimButton ? (typeof claimButton[0] === 'string' ? claimButton[0] : claimButton[0][0]) : '')
  const startElemSelector = startElem || balanceElem || claimAsStartElem || '#app'
  dbg('Проверяем стартовый элемент:', startElemSelector)
  // await expect(frame.locator(startElemSelector)).toBeVisible()

  let checkText = '', startElemFound = false
  try {
    const startLocator = pupSelector2playFunc(frame, startElemSelector).last()
    // frame.locator(startElemSelector).last()
    await startLocator.waitFor({ state: 'visible', timeout: 60000 })
    startElemFound = true
    dbg('Стартовый элемент виден:', (await startLocator.innerText()).replaceAll('\n', ' ').trim())
    let programVisibility = false

    for (let tries = 0; tries <= 10; tries++) {
      programVisibility = await startLocator.evaluate(el => window.gBot.isElementVisible(el))
      
      checkText = await controller.getStartBodyText(frame)
      if ((!DEV || programVisibility) && checkText) break
      await waitMs(500)
    }
    dbg('Стартовый элемент виден реально:', programVisibility)
  } catch (e) {
    if (e instanceof Error && e.message === '_NOT_LOADED') throw e
    if (claimAsStartElem) {
      wrn(e)
      dbg('Текст на странице:', await controller.getStartBodyText(frame))
      dbg('Не найден стартовый элемент. Проверяем кнопку клейма:', claimAsStartElem)
      await pupSelector2playFunc(frame, claimAsStartElem).last().waitFor({ state: 'attached', timeout: 5000 })
    }
  }

  if (!checkText) checkText = await controller.getStartBodyText(frame)
  if (!startElemFound || !checkText || (badText && badText.find((text: string) => checkText.includes(text)))) {
    wrn(`Бот не загружен. Стартовый элемент: ${startElemFound} Текст:`, checkText)
    throw new Error('_NOT_LOADED', { cause: '_BOT_STUCK_IN_LOAD_SCREEN' })
  }

  wrn('Стартовая страница:', checkText)

  let { balanceText, balanceNum } = await getBalance(frame, balanceElem, { timeout: 500 })
  if (balanceNum > 0) log('Баланс:', balanceNum, `(${balanceText})`)
  else {
    dbg('Ждём 5 секунд')
    await waitMs(5000) 
  }

  if (startDelay) { dbg(`Ждём дополнительно ${startDelay} мс`); await waitMs(startDelay) }

  if (closePopup) {
    dbg('Проверяем промо-акцию')
    if( await Promise.race([
      stateBackFrame(frame),
      // clickIfFound(page, '.state-back'),
      clickIfFound(frame, closePopup)
    ])
    ) {
      dbg('Закрываем промо-акцию')
      if (actionsDelay) await waitMs(actionsDelay)
    }
  }

  if (controller.mode.includes('onlystart')) {
    dbg('OnlyStart mode')
    return true
  }

  if (closeModal) {

    const closeModals = Array.isArray(closeModal) ? closeModal : [ closeModal ]
    let modalFound = false, tries = 1
    do {
      modalFound = false
      for (const modal of closeModals) {
        if (modal === 'back') {
          // await clickIfFound(page, '.state-back')
          await stateBackFrame(frame)
        } else {
          const closeResult = await clickIfFound(frame, modal, { last: true })
          if (closeResult) {
            modalFound = true
            dbg(`#${tries} Закрываем модальное окно`)
            tries++
          }  
        }
      }
    } while (modalFound && tries < 100)
  }


  if (balanceElem && balanceNum <= 0) {
    let { balanceText, balanceNum } = await getBalance(frame, balanceElem)
    log('Баланс:', balanceNum, `(${balanceText})`)
  }

  if (minerElem) {
    let { balanceText: minerText, balanceNum: minerNum } = await getBalance(frame, minerElem)
    log('Майнинг:', minerNum, `(${minerText})`)
  }
  if (controller.mode.includes('onlybalance')) {
    return true
  }

  if (actionsDelay) {
    dbg(`Ждём дополнительно ${actionsDelay} мс`)
    await waitMs(actionsDelay)
  }

      /*
    const locator = pupSelector2playFunc(frame, closePopup)
    gOpenedLocators.push(locator)
    page.addLocatorHandler(locator, async (locator) => {
      dbg('Закрываем промо-акцию')
      try {
        await Promise.any([
          clickIfFound(page, '.state-back'),
          await locator.click()
        ])  
      } catch (e) {
        wrn('Баг с закрытием промо-акции?')
        wrn(e)
      }
    })
      */
  // }

  /*
  if (closeModal) {
    dbg('Проверяем модальное окно')
    const locator = pupSelector2playFunc(frame, closeModal)
    gOpenedLocators.push(locator)
    page.addLocatorHandler(pupSelector2playFunc(frame, closeModal), async (locator) => {
      dbg('Закрываем модальное окно')
      await locator.click()
    })
  }
    */

  /*
  for (let i = 0; i < 100; i++) {
	dbg('Tapping element')
	// await frame.locator('.CoinButton--content').tap()
	// await frame.locator('body').tap()
	await touchscreen.tap(50, 50)
  }
	*/

  // if (screenShot) await page.screenshot({ path: 'preClaim' + screenShot })
  // if (DEV) await takeScreenshot(controller, 'preClaim')

  if (removeElems) await removeElemsTask(controller, removeElems)
  
  if (claimButton) {
    controller.parent = frame
    await pressClaimButtons(controller, claimButton)
  }


  await waitMs(3000)
  if (tasks) for(let task of tasks) { await botTask({ controller, frame, page }, task) }
  if (evaluate) {
    if (screenShot) await takeScreenshot(controller, 'preEval') // await page.screenshot({ path: 'afterEval' + screenShot })
    await evaluateWithTimeout(controller, frame.locator(':root'), evaluate, { evaluateArgs, timeout: evaluateTimeout ||  5 * 60 * 1000 })
    if (screenShot) await takeScreenshot(controller, screenShot) // await page.screenshot({ path: 'afterEval' + screenShot })
    /*
    const evaluatePromises = [
      frame.locator(':root').evaluate(evaluate as any, null)
    ]
    // dbg('Evaluate timeout: ', evaluateTimeout)
    const autoTimeout = evaluateTimeout || 5 * 60 * 1000
    let autoTimeoutTimer: NodeJS.Timer | null = null

    if (autoTimeout) {
      dbg('Активирован автоматический таймаут через:', autoTimeout)
      evaluatePromises.push(new Promise(res => { 
        autoTimeoutTimer = setTimeout(() => {
          dbg('evaluateTimeout after:', autoTimeout, evaluate.toString().slice(0, 30))
          res(true)
        }, autoTimeout)
        // const checkRoutine = setInterval(() => { if (!autoTimeoutTimer) { dbg('evaluate done'); clearInterval(checkRoutine); res(true)} } , 1000)
      }))
      // evaluatePromises.push(waitMs(evaluateTimeout))
    }
    await Promise.any(evaluatePromises)
    // dbg('autoTimeoutTimer BEFORE: ', autoTimeoutTimer)
    if (autoTimeoutTimer) {
      clearTimeout(autoTimeoutTimer)
      // autoTimeoutTimer = null
    }
    // dbg('autoTimeoutTimer AFTER: ', autoTimeoutTimer)
    */
  }

  // await waitMs(300000)
  return true
}

async function removeElemsTask(controller: GBotController, removeElems: string[]) {
  const { frame } = controller
  if (!frame) {
    err('Not in bot iframe')
    return false
  }
  for (const removeElem of removeElems) {
    try {
      while (true) {
        const foundEls = await pupSelector2playFunc(frame, removeElem).all()
        dbg('Найдено элементов для удаления:', foundEls.length, 'по селектору:', removeElem)
        if (!foundEls.length) break
        for (const foundEl of foundEls) {
          // await foundEl.waitFor({ state: 'attached', timeout: 500 })
          // await pupSelector2playFunc(frame, removeElem).evaluate(el => el.outerHTML = '')
          dbg('Элемент удаляется: ', removeElem)
          await evaluateWithTimeout(controller, foundEl, (el: HTMLElement) => el.outerHTML = '', { timeout: 500 })
          dbg('Элемент удалён: ', removeElem)
        }
      }
    } catch (e) {
      wrn(e)
    }
  }
  dbg('Удаление элементов завершено:', removeElems)
  return true
}

async function botTask({ controller, frame, page }: { controller: GBotController, frame: FrameLocator, page: Page }, task: IBotTask) {
  async function leaveTask() {
    let closeTaskButtons = closeTask || [ 'back' ]
    if (!Array.isArray(closeTaskButtons)) closeTaskButtons = [ closeTaskButtons ]
    for (const closeTaskButton of closeTaskButtons) {
      dbg('Выхожу из задания:', closeTaskButton)
      switch (closeTaskButton) {
        case 'back': 
          await stateBackFrame(frame)
          break
        default:
          await clickIfFound(frame, closeTaskButton, { last: true })
      }
      await waitMs(2000)
    }
    return true
  }
  let { claimButton } = task
  if (claimButton && !Array.isArray(claimButton)) claimButton = [ claimButton ]

  
  const { taskEnter, closePopup, closeTask, taskCard, taskChangeTeam, taskAnswer, removeElems, waitForTimeout } = task
  let { waitFor } = task
  // if (taskAnswer && !DEV) return false

  if (taskEnter) {
    let enteredTask = taskEnter?.length ? false : true
    for (let i = 0; i < taskEnter.length; i++) {
      // const taskEnterLinkOpts: TTaskEnterButton = 
      const t = taskEnter[i]
      const [ link, taskEnterOpts ] = Array.isArray(t) ? t : [ t ]
      /*
      dbg(taskEnterOpts)
      dbg('Checking window.button')
      dbg(await frame.locator(':root').evaluateHandle('document.querySelector('+ link +')'))
      dbg('Checking:', link)
      // dbg(await page.evaluateHandle(link))
      await frame.locator(':root').evaluate(l => { window.dbg('Evaluate:', l); window.dbg(document.querySelector('[srcset*=checkin]')) }, link)
      */
      if (await clickIfFound(frame, link, { last: taskEnterOpts?.last ? true : false })) enteredTask = true
      else if (taskEnterOpts?.required) return false
    }
    if (!enteredTask) return false
  }

  if (closePopup) {
    while (true) {
      try {
        await expect(pupSelector2playFunc(frame, closePopup)).toBeHidden()
        break
      } catch (e) {
        dbg('Закрываем промо-акцию / обучение')
        await pupSelector2playFunc(frame, closePopup).click()
      }
    }
  }

  waitFor = waitFor || taskCard
  if (waitFor) {
    try {
      await expect(pupSelector2playFunc(frame, waitFor).first()).toBeVisible({ timeout: waitForTimeout || 20000 })
      dbg('Элемент виден:', waitFor)
    } catch (e) {
      wrn(e)
      wrn(`Не найден элемент игры ${waitFor}. Завершаем задание`)
      await leaveTask()
      return false
    }
  }
  if (removeElems) {
    await removeElemsTask(controller, removeElems)

    // for (const removeElem of removeElems) {
    // let removeTaskLocator = pupSelector2playFunc(frame, removeElem)
      // await removeTaskLocator.highlight()

      // if (taskCard) {
      //  removeTaskLocator = pupSelector2playFunc(frame, taskCard).filter({ has: pupSelector2playFunc(frame, removeTaskLocator) })
      // }
      
      // dbg('Remove elem:', removeElem, 'Card:', taskCard)
      // await evaluateWithTimeout(controller, removeTaskLocator, (node: HTMLElement) => node.outerHTML = '')
      // try {
        // await expect(removeTaskLocator).toBeHidden()
        // dbg('Elem is removed:', removeElem)
      // } catch (e) {
      //   dbg('Elem is NOT removed:', removeElem, e)        
      // }
    // }
  }

  if (taskChangeTeam) {
    controller.parent = frame
    await changeTeamTask(controller, taskChangeTeam)
    await waitMs(2000)
  }

  if (taskAnswer) {
    const [ selector, question ] = taskAnswer
    // dbg('All answers:', (new Answers).getAnswers())
    const answer = await controller.getBotAnswers(controller.bot.name, question)
    dbg(`Got answer on ${question} (${typeof answer}):`, answer)
    if (typeof answer !== 'string') {
      wrn(`Ответ на ${question} не найден (${typeof answer}):`, answer)
      await leaveTask()
      return false  
    }
    await inputTextOpt(frame, selector, answer)        
  }
  if (claimButton) {
    controller.parent = frame
    await pressClaimButtons(controller, claimButton, { last: true })
    // const selector = 'iframe >>> '+ pupSelector2playFunc(page, claimButton, { getOnlyText: true })
  }
  
  await leaveTask()
  dbg('Задание выполнено')
  return true
  // dbg('Ждём 500 секунд')
  // await waitMs(500000)
}

async function inputTextOpt(parent: Page | FrameLocator, selector: string, text: string | number) {
  try {
    dbg ('Ввожу текст:', text)
    await pupSelector2playFunc(parent, selector).pressSequentially(text + '')
  } catch (e) {
    wrn('Не могу ввести:', e)
  }
}

async function changeTeamTask(controller: GBotController, taskChangeTeam: IBotTask['taskChangeTeam']) {
  const frame = controller.parent
  const {
    // wantTeamName,
    teamNameElem,
    inTeam,
    enterTeam,
    leaveTeam
  } = taskChangeTeam!

  const wantTeamName = await controller.getBotAnswers(controller.bot.name, 'wantTeamName') as string
  // dbg('Answers:', wantTeamName)
  // const { wantTeamName }: { wantTeamName: string } = answer
  dbg('Хочу в команду:', wantTeamName)
  if (!wantTeamName || typeof wantTeamName !== 'string') return

  if (!await waitForSelectorOpt(frame, inTeam)) {
    dbg('Не в команде?')
    controller.inputText = wantTeamName
    await pressClaimButtons(controller, enterTeam)
    return
  }
  try {
    const myTeamName = await pupSelector2playFunc(frame, teamNameElem).innerText()
    dbg('Текущая команда:', myTeamName)
    if (myTeamName.includes(wantTeamName)) return
    dbg('Выходим из команды')
    if (!leaveTeam) return
    if (!await pressClaimButtons(controller, leaveTeam)) return dbg('Невозможно выйти из команды. Отмена')
    await changeTeamTask(controller, taskChangeTeam)
  } catch (e) {
    err('Не удалось получить название команды:', e)
    return
  }
}


async function pressClaimButtons(controller: GBotController, claimButtons: string | TClaimButton[], { last = false } = {}) {
  const { parent } = controller
  if (!Array.isArray(claimButtons)) claimButtons = [ claimButtons ]
  for (let button of claimButtons) {
    if (button === 'back') {
      // await clickIfFound(page, '.state-back')
      await stateBackFrame(parent)
      await waitMs(10000)
    } else {
      if (!Array.isArray(button)) button = [ button, { last } ]
      if (button[1].inputType === 'text') {
        await inputTextOpt(controller.parent, button[0], controller.inputText)
        await waitMs(2000)
        continue
      }
      const result = await claimTask(controller, { claimButton: button })
      // dbg('result:', result, 'required:', button[1]?.required)
      if (!result && button[1].required) return false
    }
  }
  return true
}



async function claimTask(controller: GBotController, { claimButton }: { claimButton: TClaimButton }) {
  const { parent } = controller
  dbg('Проверяем награду...', claimButton)
  let isDisabled = false

  let claimButtonSelector: string = ''
  const claimOpts: IBotClaimOpts = {
    last: false,
    claimTimeout: 10000,
    claimAfterTimeout: 2000,
    claimNotVisible: false,
    claimDone: '',
    maxTries: 10,
    noCheckDisabled: false,
    removeElems: []
  }
  if (Array.isArray(claimButton)) {
    [ claimButtonSelector ] = claimButton
    if (claimButton[1]) Object.assign(claimOpts, claimButton[1])
    if (DEV) dbg('ClaimOpts:', claimOpts)
  } else {
    claimButtonSelector = claimButton
  }

  let { claimTimeout, claimAfterTimeout, claimDone, removeElems } = claimOpts
  // dbg('claimTimeout:', claimTimeout)
  // dbg('claimAfterTimeout:', claimAfterTimeout)
  
  let claimButtonText = '', allTries = 100
  for (let tries = 1; allTries && tries <= claimOpts.maxTries!; tries++, allTries--) {

    let claimButtonLocator = pupSelector2playFunc(parent, claimButtonSelector)  
    try {
      claimButtonLocator = claimOpts.last ? claimButtonLocator.last() : claimButtonLocator.first()
      await claimButtonLocator.waitFor({ timeout: tries <= 1 ? claimTimeout : 500 })
    } catch (e) {
      wrn('Кнопка клейма НЕ найдена:', claimButtonLocator)
      if (DEV) wrn(e)
      return tries > 1 ? true : false
    }

    try {
      let newClaimButtonText = await claimButtonLocator.innerText({ timeout: tries <= 1 ? claimTimeout : 500 })
      if (newClaimButtonText) newClaimButtonText = newClaimButtonText.replaceAll('\n', ' ')
      if (claimButtonText && newClaimButtonText && claimButtonText !== newClaimButtonText) {
        dbg(`Кнопка клейма изменилась: "${claimButtonText}" => "${newClaimButtonText}"`)
        tries = 1
      }
      claimButtonText = newClaimButtonText
    } catch (e) {
      claimButtonText = e instanceof Error ? e.message : '???'
    }
    dbg(`[${allTries} left][${tries}/${claimOpts.maxTries}] Кнопка клейма видима:`, claimButtonText)

    if (tries === 1 && !claimOpts?.noCheckDisabled) {
      try {
        isDisabled = await claimButtonLocator.isDisabled({ timeout: 2000 })
        // isHidden = await pupSelector2playFunc(frame, claimButton).first().isHidden({ timeout: 2000 })
      } catch (e) {
        if (DEV) wrn(e)
      }  
    } else {
      if (tries === claimOpts.maxTries) {
        if (!claimButtonText.trim()) {
          dbg('Пустой текст кнопки клейма. Скриншотим')
          await takeScreenshot(controller, 'CLAIM_NO_TEXT')
        }
      }
    }

    /*
    if (isDisabled && claimOpts?.noCheckDisabled) {
      // await waitMs(claimOpts.claimTimeout!)
      // continue
      await evaluateWithTimeout(claimButtonLocator, (button: HTMLButtonElement) => button.disabled = false)
      // claimButtonLocator.evaluate((button: HTMLButtonElement) => button.disabled = false)
      isDisabled = false
    } else {
      
      if (DEV) {
        // await claimButtonLocator.isEnabled({ timeout: 2000 })
        // dbg('Button is enabled')
        // await claimButtonLocator.isVisible({ timeout: 2000 })
        // dbg('Button is visible')
      }      
    }
    */

    // await frame.$(claimButton + '[disabled]') !== null

    // TODO: Доделать проверку кнопки
    // const claimCheck = false
    // const claimCheck = claimDone && await frame.evaluate(() => claimDone, frame)
    const claimCheck = claimDone && (typeof claimDone === 'string' ?
      await waitForSelectorOpt(parent, claimDone, { last: true }) : 
      await claimDone(parent, claimButtonSelector)
    )
      // await page.evaluate(([ claimButtonSelector, claimDoneFunc ]) => { 
      //   return new Function(`return ${claimDoneFunc.toString()}.apply(null, )) 
      // }, 
      // [ claimButton, claimDone.toString() ])
    // if (isDisabled || isHidden || claimCheck) {
    if (isDisabled || claimCheck) {
      dbg('Кнопка УЖЕ нажата. Disabled:', isDisabled, 'ClaimDone:', claimCheck)
      // dbg('Кнопка УЖЕ нажата. Disabled:', isDisabled, 'Hidden:', isHidden, 'ClaimDone:', claimCheck)
      /*
      if (isDisabled) {
        dbg('Проверим на баг')
        await waitMs(5 * 1000)
        dbg('Disabled:', await frame.locator(claimButtonSelector, { timeout: 1000 }).first().isDisabled())
        await waitMs(5 * 60 * 1000)
      }
      */
      return false
    }

    /*
    if (!DEV) {
      if (!await clickIfFound(frame, claimButtonSelector)) {
        wrn('Кнопка НЕ найдена')
        return true
      }
  
    }
    */
    
    if (removeElems?.length) await removeElemsTask(controller, removeElems)

    dbg('Жмём на кнопку:', claimButtonSelector)
    try {
      // await pupSelector2playFunc(frame, claimButtonSelector).first().click({ timeout: claimOpts.claimTimeout })
      await claimButtonLocator.click({ timeout: tries <= 1 ? claimTimeout : 500 })
    } catch (e) {
      if (true || DEV) {
        wrn (e)
      }
        
      // if (typeof e === 'object') wrn (Object.keys(e))
      let clicked = false
      if (e instanceof Error) {
        const lastErrInStack = e.stack?.split('\n').findLast(lastErr => lastErr.includes('element is'))
        wrn('Element status:', lastErrInStack)
        const detectedErr = [ 
          // 'performing click action', 
          'element is not stable',
          'element is visible, enabled and stable'
        ].find(detErr => lastErrInStack?.includes(detErr))
        if (detectedErr) {
          // wrn(e.stack)
          wrn('Detected error:', detectedErr, e.name, claimButtonSelector)
          if (detectedErr.includes('not stable') || claimOpts.claimNotVisible) {
            await evaluateWithTimeout(controller, claimButtonLocator, (el: HTMLButtonElement) => { el.scrollIntoView(); el.click(); return true })
            dbg('Выполняем программный клик')
            clicked = true
          } else {
            // await takeScreenshot(controller, 'CLAIM_FAILED')
          }
        }
      }
        
      if (!clicked) {
        dbg('Кнопка УЖЕ нажата!')
        return tries > 1 ? true : false  
      }
    }
    
    /*
    dbg('Тапаем?')
    await pupSelector2playFunc(frame, claimButton).first().tap()
    // await frame.locator(pupSelector2playFunc(frame, claimButton, { getOnlyText: true })).tap()
    dbg('Тапнули?')
    */

    dbg('Кнопка нажата. Ждём', claimAfterTimeout === 2000 ? '2 секунды' : claimAfterTimeout)
    // claimAfterTimeout = 2000
    await waitMs(claimAfterTimeout!)
  }
  return true
}

async function waitForSelectorOpt(parent: Page | FrameLocator, selector: string, { timeout = 2000, last = false } = {}) {
  try {
    // await parent.locator(selector).waitFor({ timeout })
    if (last) {
      await pupSelector2playFunc(parent, selector).last().waitFor({ timeout })
    } else {
      await pupSelector2playFunc(parent, selector).first().waitFor({ timeout })
    }
    return true
  } catch (e) {
    if (DEV) {
      wrn('Опциональный элемент не найден:', selector)
      wrn(e)
    }
  }
}

/*
async function clickUntilDisappeared(parent: Page | FrameLocator, selector: string | Locator, clickOpts: IBotClickOpts = {}) {
  const maxTries = 100
  const { timeout = 2000 } = clickOpts
  for (let tries = 1; tries <= maxTries; tries++) {
    if (!await clickIfFound(parent, selector, Object.assign(clickOpts, { timeout: tries === 1 ? 30000 : timeout } ))) {
      dbg ('All done. Element not found:', selector)
      return true
    }
    dbg ('Element found:', selector)
    await waitMs(500)
  }
  return false
}
*/

async function clickIfFound(parent: Page | FrameLocator, selector: string | Locator, clickOpts: IBotClickOpts = {}) {
  const { timeout = 2000, exact = false, last = false, log = true } = clickOpts
  try {
    dbg('Пытаемся кликнуть:', selector)
    // dbg(parent)
    if (last) {
      await pupSelector2playFunc(parent, selector, { exact }).last().click({ timeout })
    } else {
      await pupSelector2playFunc(parent, selector, { exact }).first().click({ timeout })
    }
    dbg('Пытаемся кликнуть: УСПЕШНО')
    return true
  } catch (e) {
    if (log) {
      wrn('Опциональный элемент для клика не найден:', selector)
      if (DEV) {
        wrn(e)
        // dbg(`[${tries}/${maxTries}] clickUntilDisappeared:`, clickUntilDisappeared, 'found:', found)
      }
    }
    // parent.locator(':root').evaluate(selector => { window.dbg(selector); window.dbg(document.querySelector(selector)); return true}, selector)
  }  
  return false
}

function buildFuncFromLocators(locatorsArray: Locator[]) {
  // dbg(locatorsArray)
  let funcText = `page.${locatorsArray[0]}`
  for (let i = 1; i < locatorsArray.length; i++) {
    funcText += `.or(page.${locatorsArray[i]})`
  }
  // dbg('Built:', funcText)
  return funcText
}


async function startIframe(controller: GBotController, opts: { fast: boolean }) {
  const { page } = controller
  const maxTries = 10, timeout = 6000
  let confirmFound = false

  async function confirmClick() {
    const { confirmLocator } = controller

    while (true) {
      await waitMs(1000)
      dbg('state:', controller.state, 'iframeFound:', !!iframeFound)
      if (iframeFound || !controller.state.startsWith('OpenBot')) break
      if (await clickIfFound(page, confirmLocator, { timeout, exact: true, last: true, log: false })) {
        confirmFound = true
      }
    }
  }
  /*
  try {
    const iframe = await getNewIframe(controller, opts)
    if (iframe) return iframe
  } catch (e) {
    dbg('Iframe not ready:', e)
  }
  */
  // const confirmLocator = page.getByRole('button', { name: inAMode ? 'Confirm' : 'Launch', exact: true })
  // let iframeFound: FrameLocator | null = null
  // controller.page.once('framenavigated', (data) => dbg('iFrame opened!', data.url()))
  // dbg ('Waiting for confirm locator')
  // await confirmLocator.waitFor()
  // dbg ('Confirm locator found')

  // clickUntilDisappeared(page, confirmLocator)
  // clickIfFound(page, confirmLocator, { timeout: 30000, exact: true, last: true, log: true })
  // await waitMs(500)
  // clickIfFound(page, confirmLocator, { timeout: 30000, exact: true, last: true, log: false })

  // dbg ('Waiting for iframe')
  const iframeFound = await controller.waitForIframe({ maxTries, timeout })
  confirmClick()
  // const iframeFound = await controller.getNewIframe()
  
  /*
  const [confirmFound, iframeFound] = await Promise.all([
    // confirmLocator.hover(),
    clickIfFound(page, confirmLocator, { timeout: 30000, exact: true, last: true }),
    controller.getNewIframe(),
  ])

  for (let tries = 1; tries <= 3; tries++) {
    const result = await Promise.any([
      // confirmLocator.hover(),
      controller.getNewIframe(),
      clickIfFound(page, confirmLocator, { timeout: 30000, exact: true, last: true }),
    ])
    dbg('Result:', typeof result, result)
    if (typeof result !== 'boolean') return result
  }
  */

  
  // const frameNavigated = await new Promise(resolve => controller.page.once('framenavigated', (data) => { dbg('iFrame opened:', data.url()); resolve(true) }))
  // wrn('iframeFound:', !!iframeFound)  
  dbg ('confirmFound:', confirmFound, 'iframeFound:', !!iframeFound)
  // await clickIfFound(page, confirmLocator, { timeout: 30000, exact: true, last: true })
    // return page.frameLocator('iframe').last()

  // return await getNewIframe(controller, { fast: true })
  // return typeof result !== 'boolean' ? result : await controller.getNewIframe()
  // return null
  return iframeFound
}


async function startBot(controller: GBotController) {
  try {
    const { page } = controller
    const { tgRefLink } = controller.bot
    dbg('Запускаем бота:', page.url())
  
    const fastStart = tgRefLink?.includes('startapp=')
    // if (!page.url().includes('#') || page.url().includes('#?tgaddr')) {
    if (fastStart) {
      dbg('Fast start iframe')
      // const iframe = 
      return await startIframe(controller, { fast: true })
      // return await getIframe(page)
    }
    dbg('NO fast start iframe...')
  
    let { tgStartButtons: startButtons, tgStartButtonsRole: startButtonsRole = 'button' } = controller.bot
  
    const { blueButtonPlaySelector, blueButtonPlayAndMenuSelectorA } = gDef
    const inAMode = page.url().includes('/a/')
    
    let startLocators = []
    for (const name of (startButtons || gDef.startFrameInlineButtons)) {
      startLocators.push(page.getByRole(startButtonsRole, { name }))
      // startLocators.push(page.getByRole('link', { name }))
    }
    if (!startButtons) {
      if (inAMode) {
        startLocators = [ page.locator(blueButtonPlayAndMenuSelectorA) ]
      }
      else
        startLocators.push(page.locator(blueButtonPlaySelector))
    }
    
    await eval(buildFuncFromLocators(startLocators)).last().click()
  
    dbg('Подтверждаем запуск')
    return await startIframe(controller, { fast: true })  
  } catch (e) {
    wrn ('Iframe not started:', e)
  }
}
/*
async function botClosed(page: Page) {
  try {
    await expect(page.locator('iframe').first()).toBeHidden({ timeout: 5000 })
    dbg('Бот выключен')
    return true
  } catch (e) {
    wrn(e)
    dbg('Бот НЕ выключен')
  }
}

async function confirmClose(page: Page) {
  try {
    await page.getByRole('button', { name: 'Close anyway' }).click({ timeout: 2000 })
    dbg('Подтверждаем')
    return true
  } catch(e) {
    dbg('Подтверждение не требуется')
  }
  return false
}
  */


/*
async function stopBot(page: Page) {
  for (let tries = 1; tries <= 10; tries++) {

    dbg(`#${tries} Выключаем бота`)
    if (!await confirmClose(page)) {
      try {
        await page.locator('.popup-close').first().click({ timeout: 3000 })
      } catch (e) {
        wrn('Кнопка выключения не найдена:', e)
        if (await botClosed(page)) return true
        throw e
      }
      await waitMs(1000)
      // await clickIfFound(page, '.popup-buttons button')
      
      await confirmClose(page)
    }
    
    // await page.evaluate(() => {
    //  const confirmButton = document.querySelector('.popup-buttons button') as HTMLElement
    //  if (confirmButton) confirmButton.click()
    // })
    
    if (await botClosed(page)) return true
  }
  dbg('Бот НЕ выключен')
  await waitMs(60_000)
  throw new Error('Failed to close bot')
}
*/


  /*
  await page.goto('https://web.telegram.org/k/#@Mdaowalletbot', { waitUntil: 'domcontentloaded' })
  dbg('Мы на заводе')
  let texts = await page.getByRole('link').allInnerTexts()
  dbg('link texts:', texts)
  dbg('Ждём 5 секунд')
  await waitMs(5000)  
  texts = await page.getByRole('link').allInnerTexts()
  dbg('link texts:', texts)
  await page.goto('https://web.telegram.org/k/#@BFDCoin_bot', { waitUntil: 'domcontentloaded' })
  dbg('Мы на BFD. Ждём 5 секунд')
  await waitMs(5000)
  await page.goto('https://web.telegram.org/k/#@tapswap_mirror_1_bot', { waitUntil: 'domcontentloaded' })
  dbg('Мы на TapSwap. Ждём 5 секунд')
  await waitMs(5000)
  */

  

// async function playUsers(users: string[] = Object.keys(myUsers), bots = Object.keys(gBots), mode = [ 'all' ] ) {
async function playUsers(controller: GBotController) {
  const { users } = controller
  dbg('Users:', users)

  type TUsers = keyof typeof myUsers

  const userStats: { [key in TUsers ]?: IGameStats } = {}

  //do {
    for (const userName of users) {
      const userConfig = myUsers[userName as TUsers]
      if (userConfig) {
        controller.setUserConfig(userName, userConfig)
        dbg(controller.userConfig)

        // const stats = await playTGUser(userConfig, bots, mode)
        try {
          const stats = await playTGUser(controller)
          userStats[userName as TUsers] = stats  
        } catch (e) {
          err('playTGUser failure:', e)
        }
      } else {
        // Only start telegram in mobile bypass mode
        await playTGUser(controller)
      }
    }
  // } while (bots.length === 1)
  dbg('Все юзеры сыграли!')
  for (const userName of users) {
    if (myUsers[userName as TUsers]) {
      gBot.logPrefix = `${capitalize(userName)}`
      dbg('Финальная статистика:')
      printStats(userStats[userName as TUsers]!)
    }
  }
  if (!DEV || controller.mode.includes('forcestop') || controller.mode.includes('fullstop')) process.exit()
}

let gBotController: GBotController
(function onStart() {
  // dbg('Process argv:', process.argv)
	dbg('Args:', process.argv.slice(2))
	// process.exit()
	const args = process.argv.slice(DEV ? 3 : 2).map((arg => arg.split(',')))
	// const [ argUsers, argBots, mode ] = args
	// dbg(argUsers, argBots, mode)
  if (DEV && args.length) dbg('Real args:', args)
	// process.exit(1)
  gBotController = new GBotController(args)
	
	// if ()
	// if (infinite)
	// playUsers(argUsers, argBots, mode)	
	playUsers(gBotController)
})()


/*
process.on('uncaughtException', e => {
  err('uncaughtException detected:')
  err(e)
})
*/

// playUsers([ 'purifier' ], [ 'Clayton' ])
// playUsers([ 'ergamon' ], [ 'Белый YesCoin' ])
// playUsers([ 'ergamon' ], [ 'Жёлтый YesCoin' ])
// playUsers([ 'ergamon' ], [])
// playUsers([ 'executor (parkan)' ], [])
