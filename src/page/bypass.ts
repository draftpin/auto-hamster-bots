import { BrowserContext, Page, Route, Request, Frame } from 'playwright'
// import puppeteer from 'puppeteer'
import { dbg, wrn } from '../utils.js'
export const waitForDOMToSettle = (page: Frame | Page , timeoutMs = 30000, debounceMs = 1000) =>
    page.evaluate(
      (timeoutMs: number, debounceMs: number) => {
        let debounce = (func: Function, ms = 1000) => {
          let timeout: NodeJS.Timeout
          return (...args: any) => {
            console.log("in debounce, clearing timeout again");
            clearTimeout(timeout)
            timeout = setTimeout(() => {
              func.apply(this, args)
            }, ms)
          }
        }
        return new Promise<void>((resolve, reject) => {
          let mainTimeout = setTimeout(() => {
            observer.disconnect()
            reject(new Error("Timed out whilst waiting for DOM to settle"));
          }, timeoutMs)
   
          let debouncedResolve = debounce(async () => {
            observer.disconnect()
            clearTimeout(mainTimeout)
            resolve()
          }, debounceMs)
   
          const observer = new MutationObserver(() => {
            debouncedResolve();
          })
          const config = {
            attributes: true,
            childList: true,
            subtree: true,
          };
          observer.observe(document.body, config);
        })
      },
      timeoutMs,
      debounceMs
    )

export function rightClickEnabler() {
  // if (location.hostname === 'web.telegram.org') return
  window.addEventListener("contextmenu", rightClickEnable, true)
  window.addEventListener("contextmenu", rightClickEnable, false)
  document.addEventListener('contextmenu', rightClickEnable, true)
  document.addEventListener('contextmenu', rightClickEnable, false)
  function rightClickEnable(e: Event) { e.stopPropagation() }
}

export function getRandomiOSUserAgent() {
    const iOSVersions = ['14_0', '14_1', '14_2', '14_3', '14_4', '14_5', '14_6', '14_7', '14_8',
                            '15_0', '15_1', '15_2', '15_3', '15_4', '15_5', '15_6', '15_7',
                            '16_0', '16_1', '16_2', '16_3', '16_4', '16_5', '16_6', '16_7',
                            '17_0', '17_1', '17_2', '17_3', '17_4', '17_5'];
    const iPhoneModels = ['iPhone11,2', 'iPhone11,4', 'iPhone11,6', 'iPhone11,8', 'iPhone12,1',
                            'iPhone12,3', 'iPhone12,5', 'iPhone13,1', 'iPhone13,2', 'iPhone13,3',
                            'iPhone13,4', 'iPhone14,2', 'iPhone14,3', 'iPhone14,4', 'iPhone14,5'];
    const randomVersion = iOSVersions[Math.floor(Math.random() * iOSVersions.length)];
    const randomModel = iPhoneModels[Math.floor(Math.random() * iPhoneModels.length)];
    return `Mozilla/5.0 (${randomModel}; CPU iPhone OS ${randomVersion} like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/15.0 Mobile/15E148 Safari/604.1`;
}



export async function bypassCSP(context: BrowserContext) {  // Перехватываем запросы
    /*
    await context.route('**', async (route, request) => {
         const url = request.url()
         dbg('Route:', url)
      return route.continue()
    })
    */

    async function patchRoute(route: Route, request: Request) {
      const url = request.url()
      dbg('PATCHING ROUTE:', url)
      // if (badHosts.find(badHost => new URL(url).host.includes(badHost))) return route.abort()
      try {
          const response = await route.fetch() // Получаем оригинальный ответ
      
          // Изменяем заголовки
          const headers = { ...response.headers() }
          // dbg('ДО:', headers)
          delete headers['x-frame-options'] // Удаляем заголовок X-Frame-Options
          delete headers['content-security-policy']
          // dbg('ПОСЛЕ:', headers)
  
          // Возвращаем ответ без X-Frame-Options
          return await route.fulfill({
              status: response.status(),
              headers: headers,
              body: await response.body(),
          })
      } catch (e) {
          wrn('Route hook error on url:', url)
          wrn(e instanceof Error ? e.message : e)
          return false
      }
    }

    // await context.route('**', patchRoute)
    const patchRoutes = [
      'https://telegram.blum.codes/*',
      // 'https://game.hrum.me/*',
      'https://tg.vanilla-finance.com/',
      'https://tonclayton.fun/*',
      'https://boink.boinkers.co/*',
      'https://www.binance.com/game/tg/moon-bix'
    ]
    for (const needPatchRoute of patchRoutes) {
      await context.route(needPatchRoute, patchRoute)
    }
}

export function emitMobile(deviceName: any) {
  let platform = 'ios'
  if (!['iPhone', 'iPad'].find(iosDeviceName => deviceName.includes(iosDeviceName)))
     platform = 'android'

  const hash = location.hash
  
  // console.log('[GBOT] Emit Iphone?')
  if (hash.includes('tgWebAppPlatform')) {
    location.hash = hash.replace(/tgWebAppPlatform=[a-z]*\&/g, `tgWebAppPlatform=${platform}&`)
    console.log('[GBOT] Заменяем HASH:', location.href)
  }

  Object.defineProperty(navigator, 'platform', {
    get: function() { return platform === 'ios' ? 'iPhone' : 'Android' }
  })
  Object.defineProperty(navigator, 'vendor', {
      get: function() { return platform === 'ios' ? 'Apple Computer, Inc.' : 'Google Inc.' }
  });
  Object.defineProperty(navigator, 'deviceMemory', {
      get: function() { return undefined }
  });
  Object.defineProperty(navigator, 'maxTouchPoints', {
      get: function() { return 5 }
  })

}


export function emitIphone() {
  const hash = location.hash
  // console.log('[GBOT] Emit Iphone?')
  if (hash.includes('tgWebAppPlatform')) {
    location.hash = hash.replace(/tgWebAppPlatform=[a-z]*\&/g, 'tgWebAppPlatform=ios&')
    console.log('[GBOT] Заменяем HASH:', location.href)
  }
  Object.defineProperty(navigator, 'platform', {
    get: function() { return 'iPhone' }
  })
  Object.defineProperty(navigator, 'vendor', {
      get: function() { return 'Apple Computer, Inc.' }
  });
  Object.defineProperty(navigator, 'deviceMemory', {
      get: function() { return undefined }
  });
  Object.defineProperty(navigator, 'maxTouchPoints', {
      get: function() { return 5 }
  })
}

export function emitIphoneOld() {
      function updateIframeLink () {
        const url = location.href
        if (!url.startsWith('https://')) {
            return setTimeout(updateIframeLink, 50)
        }
        // const iframe: HTMLIFrameElement | null = document.querySelector('iframe')
        // console.log('[ACLAIMER] Iframe:', iframe)
        // dbg('location:', url)
        if (url.includes('tgWebAppPlatform')) {
            location.href = url.replace(/tgWebAppPlatform=[a-z]*\&/g, 'tgWebAppPlatform=ios&')
            dbg('Заменяем HREF:', location.href)
        }
      }
      updateIframeLink()
        // console.log('Iframe?', iframe)
        // if (iframe) {
        /*
            let src = iframe.src
            console.log('Iframe src:', src)
            iframe.src = src.replace(/tgWebAppPlatform=web/g, 'tgWebAppPlatform=ios')
            console.log('Ссылка обновлена:', iframe.src)
        */
        // }
    // }
    // setTimeout(updateIframeLink, 500)
    /*
    const iframe: HTMLIFrameElement | null = document.querySelector('iframe.payment-verification')
    console.log('No iframe')
    if (iframe) {
        let src = iframe.src
        console.log('Iframe src:', src)
        iframe.src = src.replace(/tgWebAppPlatform=web/g, 'tgWebAppPlatform=ios')
        console.log('Ссылка обновлена:', iframe.src)
    }
    */
    /*
    Object.defineProperty(navigator, 'userAgent', {
        get: function() { return userAgent || getRandomiOSUserAgent() }
    })
    */
}

/*
export function touchTap(button: HTMLElement) {
  const getRandomInRange = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min
  function simulateTouchEvent(element: HTMLElement, eventType: string, clientX: number, clientY: number) {
    const touchObj = new Touch({
      identifier: Date.now(),
      target: element,
      clientX: clientX,
      clientY: clientY,
      radiusX: 2.5,
      radiusY: 2.5,
      rotationAngle: 10,
      force: 0.5,
    })

    const touchEvent = new TouchEvent(eventType, {
      bubbles: true,
      cancelable: true,
      touches: [touchObj],
      targetTouches: [],
      changedTouches: [touchObj],
      shiftKey: true,
    })

    element.dispatchEvent(touchEvent)
  }
  console.log('[ACLAIMER] button:', button)
  const rect = button.getBoundingClientRect()
  console.log('[ACLAIMER] button rect:', rect)

  const randomX = getRandomInRange(rect.left, rect.right)
  const randomY = getRandomInRange(rect.top, rect.bottom)

  simulateTouchEvent(button, 'touchstart', randomX, randomY)

  setTimeout(function () {
    simulateTouchEvent(button, 'touchend', randomX, randomY)
  }, 100)
}
*/
