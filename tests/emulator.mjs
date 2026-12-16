import {chromium} from 'playwright'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
const adb=(...args)=>execFileSync('adb',args,{encoding:'utf8'}).trim()
assert.equal(process.env.GITHUB_ACTIONS,'true')
assert.equal(adb('shell','getprop','ro.kernel.qemu'),'1')
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms))
const browser=await chromium.connectOverCDP('http://localhost:9222')
const page=browser.contexts()[0].pages()[0]
page.setDefaultTimeout(12000)
const click=async text=>{console.log('Tap',text);await page.getByText(text,{exact:typeof text==='string'}).first().click()}
async function androidTap(pattern){
 for(let attempt=0;attempt<4;attempt++){
 await wait(1200)
 adb('shell','uiautomator','dump','/sdcard/window.xml')
 const xml=adb('shell','cat','/sdcard/window.xml')
 const labels=[]
 for(const [,text,l,t,r,b] of xml.matchAll(/ text="([^"]*)"[^>]*?bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/g)){
 if(text)labels.push(text)
 if(pattern.test(text)){adb('shell','input','tap',String(Math.floor((+l + +r)/2)),String(Math.floor((+t + +b)/2)));return}
 }
 console.log(labels)
 }
 throw Error('Missing Android prompt '+pattern)
}
try{
 await click('Scan apps')
 await click('SwipeFixture')
 await click('Remove')
 await click(/^Review queue ·/)
 await click('Review removal')
 await click('Confirm removal')
 await androidTap(/^(OK|Uninstall)$/i)
 await wait(3000)
 assert.equal(adb('shell','pm','list','packages','org.example.swipefixture'),'')
 console.log('Uninstall verified')
 await click('Home')
 await click('Select files')
 await androidTap(/^SwipeCheck(\.txt)?$/i)
 await click('SwipeCheck.txt')
 await click('Remove')
 await click(/^Review queue ·/)
 await click('Review removal')
 await click('Confirm removal')
 await wait(3000)
 assert.ok(!adb('shell','ls','/sdcard/Download').includes('SwipeCheck.txt'))
 console.log('File removal verified')
}finally{console.log(await page.locator('body').innerText());await browser.close()}
