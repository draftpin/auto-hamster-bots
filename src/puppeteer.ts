import puppeteer, { KnownDevices } from 'puppeteer'
import fs from 'fs'
import { dbg, log, err, wrn, waitMs, getHostName, gBot, capitalize } from './utils.js'
import { emitIphone, getRandomiOSUserAgent, waitForDOMToSettle } from './page/bypass.js'
import { gBots, gDef, IPlayBot } from './gBots.js'

// Read localstorage

const iPhone = KnownDevices['iPhone 13']

/*
const tokens = {}
for (let i = 0; i < localStorage.length; i++) {
  tokens[localStorage.key(i)] = localStorage.getItem(localStorage.key(i))
}
console.log(tokens)
copy(tokens)
*/

async function playUsers() {
  const users = [ 
    'executor (parkan)',
    'myaguard', 
    'purifier',
    'impressor',
  ]
  for (const userName of users) {
    await playTGUser(userName)
  }
}
playUsers()

async function getUserGames(page: puppeteer.Page) {
  let userGames: string[] = []
  while (true) {
    dbg('Проверяем новые игры')
    const seenUserGames = await page.$$eval('div.user-title', els => els.map(el => el.innerText))
    if (userGames.length === seenUserGames.length) {
      dbg('Все игры загружены')
      break
    }
    userGames = seenUserGames
    // dbg(userGames)
    const lastSeenGame = userGames[userGames.length-1].split(' ')[0]
    dbg('Скроллим к игре:', lastSeenGame)
    await page.locator(`::-p-text(${lastSeenGame})`).scroll()
    dbg('Прогружаем новые игры')
    await waitForDOMToSettle(page)
  }
  return userGames
}

async function playTGUser(userName: string) {
  dbg('Играем за юзера:', userName)
  gBot.logPrefix = `${capitalize(userName)}`
  const tgAuth = JSON.parse(fs.readFileSync(`localStorage/${userName}.json`).toString())

  // Launch the browser and open a new blank page
  // const browser = await puppeteer.launch( { headless: false } )
  const browser = await puppeteer.launch( { headless: true } )
  const page = await browser.newPage()

  // const userAgent = 'Mozilla/5.0 (iPhone; CPU iPhone OS 13_2_3 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/13.0.3 Mobile/15E148 Safari/604.1'
  const userAgent = getRandomiOSUserAgent()
  await page.evaluateOnNewDocument(emitIphone, userAgent)
  await page.setUserAgent(userAgent)
  

  // Navigate the page to a URL.
  let status = await page.goto('https://web.telegram.org/')
  await page.evaluate((tgAuth) => {
    Object.entries(tgAuth).forEach(entry => {
      localStorage.setItem(entry[0], typeof entry[1] === 'string' ? entry[1] : JSON.stringify(entry[1]))
    })
  }, tgAuth)
  dbg('Логин')
  await page.reload({ waitUntil: 'networkidle2', timeout: 60_000 })
  
  await page.setViewport({
    width: 1080, 
    height: 600, 
    // hasTouch: true,
    // isMobile: true
  })
  
  // await page.emulate(iPhone) - not works

  dbg('Переключаемся на игры')
  await page.locator('::-p-text(Игры)').click()
  await waitForDOMToSettle(page)
  await waitMs(2000)

  //document.querySelectorAll('div.user-title').forEach((t: HTMLElement) => console.log(t.innerText))
  // dbg()
  // const userGames = await getUserGames(page)

  await playBots(page)
  // await browser.close()
  dbg('Сыграли за юзера', userName)

  return true
}

/*
try {
  await page.locator('.ListItem.chat-item-clickable').click()
} catch (e) {
  err(e)
}
*/


/*
page.on('request', request => {
  dbg(request.url())
})

page.on('response', response => {
  dbg(response.url())
})
*/

async function startFrame(page: puppeteer.Page, startButtons: string[]): Promise<puppeteer.Frame> {
  function preFormatButtons(buttons: string[]) {
    return buttons.map(buttonText => `.reply-markup ::-p-text(${buttonText})`) 
  }

  dbg('Запускаем бота')
  const { blueButtonMenuSelector } = gDef

  if (!startButtons) {
    startButtons = [
      blueButtonMenuSelector,
      ...preFormatButtons(gDef.startFrameInlineButtons)
    ]
  } else {
    startButtons = preFormatButtons(startButtons)
  }

  const blueButtonValue = await page.locator(blueButtonMenuSelector).wait()
  dbg('Кнопки бота загружены:', blueButtonValue)


  await Promise.any(startButtons.map(startButtonSelector => page.locator(startButtonSelector).click()))
  /*
  let startButtonFound = false
  for (const startButtonSelector of startButtons) {
    const button = await page.$(startButtonSelector)
    dbg('Проверяем кнопку запуска:', startButtonSelector)
    if (button) {
      dbg('Кликаем на кнопку запуска:', startButtonSelector)
      // dbg(button)
      startButtonFound = true
      // await button.click()
      await page.locator(startButtonSelector).click()
      break
    }    
  }
  if (!startButtonFound) {
    throw new Error('Кнопка запуска НЕ найдена!')
  }
  */

  /*
  let result = await Promise.any([
    page.locator('.new-message-bot-commands-view').click(),
    page.locator('.reply-markup ::-p-text(Play)').click(),
    page.locator('.reply-markup ::-p-text(Играть)').click(),
    page.locator('.reply-markup ::-p-text(Открыть)').click(),
  ]) 
  */

  dbg('Кликаем на подтверждение, если есть')
  if (await clickIfFound(page, '.popup-buttons button::-p-text(Launch)')) {
    dbg('Подтверждаем')
  }
  dbg('Ждём открытия фрейма')
  await page.waitForSelector('iframe', { timeout: 5000 })
  const iframe = await waitForFrame(page)
  // const navigatorInfo = await iframe.evaluate(() => window.navigator)
  // dbg('Navigator:')
  // dbg(navigatorInfo)
  // await iframe.evaluate(emitIphone, getRandomiOSUserAgent())
  dbg('Появился фрейм', await iframe.title())
  return iframe
}

async function startBot(page: puppeteer.Page, tgSelector: string, tgStartButtons?: string[], userGames?: string[]) {
  for (let tries = 1; tries <= 3; tries++) {
    try {
      /*
      if (userGames && userGames.length) {
        const firstBot = userGames[0], lastBot = userGames[userGames.length-1]
        dbg('Скроллим в начало игр:', firstBot)
        await page.locator(`::-p-text(${firstBot})`).scroll()
        dbg('Скроллим в конец игр:', lastBot)
        await page.locator(`::-p-text(${lastBot})`).scroll()
      }
      */
      dbg('Открываем страницу бота:', tgSelector)
      // await getUserGames(page)
      await page.locator(tgSelector).click()
      return await startFrame(page, tgStartButtons)
    } catch (e) {
      err('Ошибка запуска:', e)
    }
  }
  return false
}

async function botClosed(page: puppeteer.Page) {
  try {
    await page.waitForSelector('iframe', { timeout: 1000})
  } catch (e) {
    dbg('Бот выключен')
    return true
  }
}

async function stopBot(page: puppeteer.Page) {
  for (let tries = 1; tries <= 10; tries++) {
    dbg(`#${tries} Выключаем бота`)
    try {
      await page.locator('.popup-close').setTimeout(3000).click()
    } catch (e) {
      wrn('Кнопка выключения не найдена:', e)
      if (await botClosed(page)) return true
      throw e
    }
    await waitMs(1000)
    // await clickIfFound(page, '.popup-buttons button')
    
    await page.evaluate(() => {
      const confirmButton = document.querySelector('.popup-buttons button') as HTMLElement
      if (confirmButton) confirmButton.click()
    })
    
    if (await botClosed(page)) return true
  }
  dbg('Бот НЕ выключен')
  await waitMs(60_000)
  throw new Error('Failed to close bot')
}

async function claimTask(frame: puppeteer.Frame, { claimButton, claimDone }: { claimButton: string; claimDone?: string | Function }) {
  dbg('Проверяем награду...')
  let button, isDisabled = false

  for (let tries = 0; tries < 10; tries++) {
    isDisabled = await frame.$(claimButton + '[disabled]') !== null

    // TODO: Доделать проверку кнопки
    // const claimCheck = false
    // const claimCheck = claimDone && await frame.evaluate(() => claimDone, frame)
    const claimCheck = claimDone && (typeof claimDone === 'string' ?
      await waitForSelectorOpt(frame, claimDone) : 
      await claimDone(frame, claimButton)
    )
      // await page.evaluate(([ claimButtonSelector, claimDoneFunc ]) => { 
      //   return new Function(`return ${claimDoneFunc.toString()}.apply(null, )) 
      // }, 
      // [ claimButton, claimDone.toString() ])
    if (isDisabled || claimCheck) {
      dbg('Кнопка УЖЕ нажата. Disabled:', isDisabled, 'ClaimDone:', claimCheck)
      return true
    }

    if (!await clickIfFound(frame, claimButton)) {
      wrn('Кнопка НЕ найдена')
      return true
    }
    
    dbg('Жмём на кнопку:', claimButton)
    await frame.locator(claimButton).click()  
    dbg('Кнопка нажата. Ждём 2 секунды')
    await waitMs(2000)
  }
}

async function playBot({
  tgSelector = '',
  tgStartButtons = null,
  claimButton = '',
  startElem,
  closePopup,
  closeModal,
  claimDone
}: IPlayBot, page: puppeteer.Page, userGames: string[]): Promise<boolean> {
  // dbg('Открываем бота:', tgSelector)
  /*
  const baseUrl = 'https://web.telegram.org'
  const url = baseUrl + '/k/#@' + tgBotName
  dbg('Переходим на страницу:', url)
  try {
    page.goto('about:blank')
    status = await page.goto(url)
  } catch (e) {
    wrn(e)
  }
  */
  dbg('Стартуем бота')
  let frame = await startBot(page, tgSelector, tgStartButtons, userGames)
  if (!frame) {
    err('Бот не запустился')
    return false
  }
  dbg('Ищем стартовый элемент')
  if (startElem || claimButton) {
    await frame.locator((startElem || claimButton)!).wait()
  } else {
    await Promise.race([
      frame.locator('#app').wait(),
      frame.locator('#root').wait(),
    ])
  }
  dbg('Найден стартовый элемент')
  // dbg('Ожидаем DOM')
  // await waitForDOMToSettle(frame)

  dbg('Бот запустился:', getHostName(frame.url()))
  dbg('Ждём 5 секунд')
  await waitMs(5000)

  if (closePopup &&
    await Promise.race([
      clickIfFound(page, '.state-back'),
      clickIfFound(frame, closePopup)
    ])
  ) {
    dbg('Закрываем промо-акцию')
    await waitMs(2000)
  }

  if (closeModal) {
    const closeResult = await clickIfFound(frame, closeModal)
    if (closeResult) {
      dbg('Закрываем модальное окно')
    }
  }

  if (claimButton) await claimTask(frame, { claimButton, claimDone })
  dbg('Задания в боте выполнены. Закрываем через 2 секунды')

  await waitMs(2000)
  await stopBot(page)
  return true
}

async function waitForSelectorOpt(parent: puppeteer.Page | puppeteer.Frame, selector: string, { timeout = 2000 } = {}) {
  try {
    await parent.waitForSelector(selector, { timeout })
    return true
  } catch (e) {
    wrn('Опциональный элемент не найден:', selector)
  }
}

async function clickIfFound(parent: puppeteer.Page | puppeteer.Frame, selector: string, { timeout = 2000 } = {}) {
  try {
    dbg('Пытаемся кликнуть:', selector)
    // dbg(parent)
    await parent.locator(selector).setTimeout(timeout).click()
    dbg('Пытаемся кликнуть: УСПЕШНО')
    return true
  } catch (e) {
    wrn('Опциональный элемент для клика не найден:', selector)
  }
  return false
}

// type TClaimDoneFunc = (parent: puppeteer.Page | puppeteer.Frame, claimButtonSelector: string)

// page.on('console', () => )


async function playBots(page: puppeteer.Page) {
  // Белый YesCoin
  // const userGames = await page.$$eval('div.user-title', els => els.map(el => el.innerText))
  const userGames = await getUserGames(page)
  dbg(userGames)

  const playedGames: string[] = []
  const failedGames: string[] = []

  for (const myBotName of Object.keys(gBots)) {
    for (let tries = 1; tries <= 3; tries++) {
      dbg('Переключаемся на:', myBotName)
      const game = gBots[myBotName]
      const { tgTitle } = game
      try {
        if (!userGames.find(userGame => userGame.includes(tgTitle))) {
          wrn('Игра не найдена:', tgTitle)
          throw new Error('_GAME_NOT_FOUND')
        }
        await playBot(game, page, userGames)
        playedGames.push(tgTitle)
        break
      } catch (e) {
        err(`#${tries} Ошибка игры в бота`, myBotName)
        err(e)
        if (e instanceof Error && e.message === '_GAME_NOT_FOUND') {
          err(`Игра ${myBotName} (${tgTitle}) не найдена. Добавить в игры?`)
          break
        }
        if (!failedGames.includes(tgTitle)) failedGames.push(tgTitle)
      }
    }
  }

  dbg('Сыграно успешно:', playedGames)
  wrn('Сыграно с ошибкой:', failedGames)
  const triedGames = playedGames.concat(failedGames)
  wrn('НЕ сыграно:', userGames.filter(userGame => !triedGames.includes(userGame)))
  // await page.goto('https://t.me/tonstationgames_bot/app?startapp=ref_jefktysectnijbgagap9lj')
  dbg('Все задания выполнены!')
}






// Set screen size.


// Type into search box.
// await page.locator('.devsite-search-field').fill('automate beyond recorder')

// dbg('Ждём 5 секунд')
// await waitMs(5000)



// await waitMs(2000)

// let frame = page.frames()[1]
// dbg(frame, frame.title(), frame.url())
/*
let textContent = await frame.$('body')
dbg('Внутри фрейма:', textContent)
const text = await frame.$eval('.chakra-button', elem => elem.textContent)
dbg('Текст внутри кнопки:', text)
*/


// Wait and click on first result.
// await page.locator('.devsite-result-item-link').click()

// Locate the full title with a unique string.
/*
const textSelector = await page
  .locator('text/Customize and automate')
  .waitHandle()
const fullTitle = await textSelector?.evaluate(el => el.textContent)
*/


function waitForFrame(page: puppeteer.Page): Promise<puppeteer.Frame> {
  let fulfill: (arg0: puppeteer.Frame) => void
  const promise: Promise<puppeteer.Frame> = new Promise(x => fulfill = x)
  checkFrame()
  return promise

  function checkFrame() {
    const frame = page.frames().find(f => f.url().length > 5 && !f.url().startsWith('https://web.telegram.org/'))
    if (frame) {
      dbg('Найден фрейм. URL:', getHostName(frame.url()))
      fulfill(frame)
    }
    else {
      dbg('Некорректный фрейм')
      page.once('framenavigated', checkFrame)
    }
  }
}


export {}