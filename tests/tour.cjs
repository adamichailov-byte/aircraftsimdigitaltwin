const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
const path=require('node:path')
const {pathToFileURL}=require('node:url')
const fs=require('node:fs')
const output=path.resolve('../tmp/atlas-review')
fs.mkdirSync(output,{recursive:true})
;(async()=>{
 const browser=await chromium.launch({headless:true,channel:'msedge',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']})
 try{
  const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'})
  page.setDefaultTimeout(10000)
  page.setDefaultNavigationTimeout(60000)
  const errors=[]
  page.on('pageerror',e=>{console.error(e);errors.push(e.message)})
  const shot=async name=>{await page.waitForTimeout(350);await page.screenshot({path:path.join(output,'tour-'+name+'.png')})}
  await page.goto(pathToFileURL(path.resolve('CabinAtlas.html')).href)
  await shot('welcome')
  for(const mode of ['allSystems','diagramView','ontologyView','aircraftStatus','aircraftStatus']){
    await page.click('#nextTour')
    assert.ok(await page.locator('#'+mode+'.active').count(),mode)
    await shot(mode)
  }
  assert.ok(await page.locator('#info .orderWhy').isVisible())
  assert.match(await page.locator('#info').innerText(),/Connector kit 07L/)
  assert.equal(await page.locator('#progress,#sim,#startInstall').count(),0)
  await page.click('#prevTour')
  await page.click('#nextTour')
  await page.click('#nextTour')
  assert.ok(await page.isHidden('#tour'))
  await page.reload()
  assert.ok(await page.isHidden('#tour'))
  for(const width of [1024,768,390,320]){
    await page.setViewportSize({width,height:844})
    await page.click('#tourButton')
    for(let i=0;i<4;i++)await page.click('#nextTour')
    await shot(width)
    await page.keyboard.press('Escape')
    assert.ok(await page.isHidden('#tour'))
    await page.click('#atlasDock [data-subject="W-LT-07L"]')
    await shot('item-'+width)
    const reason=page.locator('#info p').filter({hasText:'Waiting for Connector kit'})
    assert.ok(await reason.isVisible())
    if(width<=760){
      const box=await reason.boundingBox()
      const panel=await page.locator('#inspector').boundingBox()
      assert.ok(box.y+box.height<=panel.y+panel.height,'Reason fits the phone panel')
    }
    await page.click('.overviewLink')
    await page.click('#closeInfo')
    await page.click('#connections')
  }
  assert.deepEqual(errors,[])
  console.log('First visit, walkthrough, replay, responsive status passed')
 }finally{await browser.close()}
})()
