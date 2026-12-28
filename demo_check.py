from playwright.sync_api import sync_playwright
import time,sys,tempfile
from pathlib import Path
output=Path(tempfile.mkdtemp(prefix="nammafix-qa-"))
print("QA screenshots",output)
from PIL import Image
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome',headless=True)
 p=b.new_page(viewport={'width':1440,'height':940})
 p.set_default_timeout(4500)
 errors=[]
 p.on('pageerror',lambda e:errors.append(e.stack))
 p.on('response',lambda r:print('HTTP',r.status,r.url) if r.status>=400 and '/auth/' not in r.url else None)
 base='http://127.0.0.1:4189' if '--isolated' in sys.argv else 'http://127.0.0.1:4178'
 def capture(name):
  p.wait_for_timeout(280)
  p.screenshot(path=output/(name+'.png'))
  im=Image.open(output/(name+'.png'));im.thumbnail((970,820));im.save(output/(name+'.png'))
 def width(w):
  p.set_viewport_size({'width':w,'height':900})
 def check():
  assert p.evaluate('document.documentElement.scrollWidth <= innerWidth'),p.url
  assert not errors,errors
 def text(t):return p.get_by_text(t,exact=True).first
 def role(r):
  p.get_by_label('Demo role').select_option(r)
  if 'number' in globals():
   p.wait_for_url(base+{'citizen':'/issues/'+number,'officer':'/authority?focus='+number,'admin':'/admin?focus='+number}[r])
  else: p.wait_for_url(base+'/my-reports')
 def click(t):text(t).click()
 try:
  p.goto(base)
  p.locator('.report-card').first.wait_for()
  assert p.get_by_role('link',name='NammaFix').count()==1
  assert p.locator('.brand img').evaluate('(img)=>img.complete && img.naturalWidth>0')
  capture('desktop')
  p.get_by_role('button',name='Show Bengaluru by day').click()
  p.reload()
  p.get_by_role('button',name='Show Bengaluru at dusk').wait_for()
  capture('day')
  p.get_by_role('button',name='Show Bengaluru at dusk').click()
  for w in [320,390,768,981,1280]:
   width(w);check()
   assert p.locator('.brand').bounding_box()['width']>=119
   assert p.locator('.brand').bounding_box()['x']+p.locator('.brand').bounding_box()['width'] < p.locator('.actions').bounding_box()['x']
   if w==390:capture('mobile')
  p.get_by_role('button',name='Show Bengaluru by day').wait_for()
  click('Waste')
  assert p.locator('.report-card').count()==1
  p.get_by_label('List view').click()
  width(320);check()
  p.get_by_label('Grid view').click()
  width(1280)
  p.get_by_role('button',name='Find a report').click()
  p.get_by_label('Report ID, title or area').fill('Whitefield')
  click('Search reports')
  text('Pothole at the market crossing').wait_for()
  check()
  click('Home')
  p.locator('.report-card').first.wait_for()
  if '--sample' in sys.argv:
   click('Report an issue')
   click('Use a sample report and photo')
  else:
   role('citizen')
   click('New report')
  title='Pothole outside station '+str(int(time.time()))
  p.get_by_label('Short title').fill(title)
  if '--sample' not in sys.argv: p.get_by_label('Details').fill('A dangerous pothole caused an accident outside the station.')
  p.get_by_label('Street or landmark').fill('School Road')
  if '--sample' not in sys.argv: p.locator('input[type=file]').set_input_files('public/civic_pothole_whitefield.webp')
  capture('filing')
  click('Review report')
  click('How was this calculated?')
  assert p.get_by_label('Priority score').get_attribute('value')=='80'
  click('Edit')
  click('Review report')
  click('Submit report')
  p.wait_for_url('**/issues/*')
  number=p.url.split('/')[-1]
  text(title).wait_for()
  role('admin')
  item=p.locator('.panel').filter(has_text=title).last
  item.wait_for();capture('admin');width(375);check();width(1200)
  item.get_by_text('Verify',exact=True).click()
  sel=p.get_by_label('Assign '+number)
  p.wait_for_function("document.querySelector('[aria-label=\"Assign "+number+"\"]')?.disabled===false")
  sel.select_option(index=1)
  item.get_by_text(number+' · Assigned').wait_for()
  role('officer')
  item=p.locator('article').filter(has_text=title)
  for i in range(2):
   item.get_by_text('Move to In Progress').click()
   item.get_by_label('Resolution description').wait_for()
   capture('officer');width(360);check();width(1200)
   if '--sample' in sys.argv:
    item.get_by_text('Use a sample repair note and inspection photo').click()
   else: item.get_by_label('Resolution description').fill('Road was resurfaced at the station entrance.')
   if '--sample' not in sys.argv: item.locator('input[type=file]').set_input_files('public/bbmp_road_inspection.jpg')
   item.get_by_text('Submit resolution evidence').click()
   item.get_by_text('Resolved',exact=True).wait_for()
   role('citizen')
   text(title).wait_for()
   p.reload()
   text('Confirm repair').wait_for()
   width(375);check()
   assert p.locator('.compare img').count()==2
   click('Before')
   assert p.get_by_label('Compare before and after').input_value()=='100'
   click('After')
   assert p.get_by_label('Compare before and after').input_value()=='0'
   click('Split view')
   if i==0:
    capture('comparison')
    click('Still unresolved?')
    assert text('Reopen report').is_disabled()
    p.get_by_label('What still needs work?').fill('The edge is still broken.')
    click('Reopen report')
    text('Reopened').wait_for()
    width(1200)
    role('officer')
   else:
    click('Confirm repair')
    text('Confirmed').wait_for()
    text('The resident confirmed the repair. This report is closed.').wait_for()
    p.emulate_media(media='print')
    assert not p.get_by_text('Print report').is_visible()
    p.emulate_media(media='screen')
    check()
  p.goto(base+'/dashboard')
  p.get_by_label('Search reports').fill(number)
  text(title).wait_for()
  p.get_by_label('Status').select_option('Reported')
  text('Clear filters').click()
  text(title).wait_for()
  check()
  print('PASS',number)
 except Exception:
  capture('failure');print(p.url,errors,str(sys.exc_info()[1])[:450],flush=True);raise
 finally:b.close()
