from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import subprocess,os
server=subprocess.Popen(['node','scripts/server.mjs','--production'],env={**os.environ,'PORT':'0'},stdout=subprocess.PIPE,text=True)
base=server.stdout.readline().strip().split()[-1]+'/'
dest=Path(os.environ.get('SCREENSHOTS','../evidence'))
dest.mkdir(exist_ok=True)
try:
 with sync_playwright() as p:
  b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_BIN'),args=['--no-sandbox'])
  page=b.new_page();page.set_default_timeout(4500)
  errors=[]
  page.on('pageerror',lambda e: errors.append(str(e)))
  def visit(path):
   page.goto(base+path);page.wait_for_function("document.readyState==='complete'");page.wait_for_function("document.querySelector('main') !== null");page.wait_for_load_state('networkidle')
  def snap(name):
   page.evaluate('document.fonts.ready');page.screenshot(path=str(dest/(name+'.png')))
  for name,w,h in [('Desktop',1440,960),('Tablet',768,1024),('Mobile',390,844)]:
   page.set_viewport_size({'width':w,'height':h})
   visit('index.html');snap('Home-'+name)
   for path in ['explore','scholarships','internships','competitions','events','courses','listing-field-scholarship','saved','about','faq','contact','login','register','cms']:
    visit(path+'.html')
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'),(w,path)
    assert not page.locator('img').evaluate_all('(imgs)=>imgs.some(i=>i.complete && !i.naturalWidth)'),(w,path,'image')
   if name=='Mobile':
    page.locator('.mobilemenu summary').click();page.locator('.mobilemenu a[href="explore.html"]').click()
    page.locator('.filter-options summary').click();page.get_by_label('Category',exact=True).select_option('Internship')
    expect(page.locator('.counter')).to_have_text('8 opportunities')
  page.set_viewport_size({'width':1440,'height':960})
  visit('explore.html');snap('Explore-Desktop');page.get_by_label('Search',exact=True).fill('Community Design');expect(page.locator('.listing')).to_have_count(1)
  page.get_by_label('Location',exact=True).select_option('Baguio');expect(page.get_by_text('No matches here.')).to_be_visible()
  page.get_by_role('button',name='Clear',exact=True).click()
  page.get_by_label('Sort',exact=True).select_option('title');titles=page.locator('.listing h2').all_text_contents();assert titles[0].startswith('Accessible')
  visit('listing-field-scholarship.html');page.get_by_role('button',name='Save Island Futures Scholarship').click()
  visit('saved.html');expect(page.get_by_role('link',name='Island Futures Scholarship')).to_be_visible()
  visit('listing-field-scholarship.html');snap('Opportunity-Desktop');page.get_by_role('button',name='Try application').click()
  expect(page.locator('dialog')).to_be_visible();page.keyboard.press('Escape');expect(page.locator('dialog')).not_to_be_visible()
  page.get_by_role('button',name='Try application').click();page.get_by_role('button',name='Submit practice application').click()
  assert page.locator('#apply :invalid').count()>0
  page.get_by_label('Demo nickname').fill('Test Student');page.get_by_label('Why would you like to join?').fill('Practice field notes for a capstone.');page.get_by_role('button',name='Submit practice application').click()
  expect(page.locator('#toast')).to_contain_text('saved')
  visit('contact.html');page.get_by_label('Demo nickname').fill('Class demo');page.get_by_label('Subject').fill('Sample question');page.get_by_label('Message',exact=True).fill('Which sample brief covers fieldwork?');page.get_by_role('button',name='Save demo message').click()
  visit('register.html');page.get_by_label('Demo nickname').fill('Demo Classmate');page.get_by_role('button',name='Create demo profile').click();page.wait_for_url('**/saved.html')
  visit('cms.html');expect(page.get_by_text('Choose demo persona',exact=False)).to_be_visible()
  visit('login.html');page.get_by_label('Demo persona').select_option('editor');page.get_by_role('button',name='Enter demo').click();page.wait_for_url('**/cms.html')
  snap('CMS-Desktop')
  visit('cms.html?tab=review');expect(page.get_by_text('Sample question',exact=True)).to_be_visible()
  review=page.locator('[data-review]').first;review.locator('select').select_option('Reviewed');review.locator('button').click();expect(page.get_by_text('Contact message · Reviewed',exact=True)).to_be_visible()
  visit('cms.html?tab=edit')
  for name,val in [('title','Practice Wetland Grant'),('organization','Demo Field Studio'),('location','Dagupan'),('summary','Map a local wetland.'),('audience','Student teams'),('benefits','₱8,000 materials award'),('details','A proposal and campus adviser'),('deadline','2028-12-01'),('tags','Water, Research')]:page.locator('#edit [name="'+name+'"]').fill(val)
  page.get_by_role('button',name='Save draft').click();page.wait_for_url('**/cms.html?tab=drafts')
  row=page.locator('.adminrow').filter(has_text='Practice Wetland Grant')
  expect(row).to_be_visible();row.get_by_role('button',name='Publish',exact=True).click()
  visit('explore.html');page.get_by_label('Search',exact=True).fill('Practice Wetland');page.get_by_role('link',name='Practice Wetland Grant').click();expect(page.locator('h1')).to_have_text('Practice Wetland Grant')
  visit('cms.html?tab=listings');row.get_by_role('link',name='Edit').click();page.get_by_label('Opportunity title').fill('Revised Wetland Grant');page.get_by_role('button',name='Publish listing').click();page.wait_for_url('**/cms.html?tab=listings')
  row=page.locator('.adminrow').filter(has_text='Revised Wetland Grant');row.get_by_role('button',name='Unpublish').click()
  visit('cms.html?tab=drafts');row.get_by_role('button',name='Delete',exact=True).click();page.get_by_role('button',name='Cancel',exact=True).click();expect(row).to_be_visible()
  row.get_by_role('button',name='Delete',exact=True).click();page.get_by_role('button',name='Delete listing',exact=True).click();expect(row).to_have_count(0)
  visit('cms.html?tab=media');form=page.locator('[data-media=campus]');form.locator('input').fill('Students comparing notes on campus steps');form.locator('button').click()
  visit('index.html');expect(page.get_by_alt_text('Students comparing notes on campus steps')).to_be_visible()
  visit('cms.html?tab=settings');page.get_by_label('Edition label').fill('Classroom edition');page.get_by_role('button',name='Save settings').click();visit('index.html');expect(page.get_by_text('Classroom edition',exact=False).first).to_be_visible()
  visit('cms.html?tab=users');form=page.locator('.adminrow').filter(has_text='Demo Classmate');form.locator('[name=active]').select_option('no');form.get_by_role('button',name='Update persona').click()
  visit('login.html');assert 'Demo Classmate' not in page.locator('select').inner_text()
  visit('opportunity.html?id=missing');expect(page.get_by_role('heading',name='Listing unavailable')).to_be_visible()
  page.evaluate("localStorage.setItem('applikado.v2.row:broken','{')");page.reload();expect(page.locator('#warning')).to_contain_text('damaged')
  page.evaluate("localStorage.removeItem('applikado.v2.row:broken')")
  axe=os.environ.get('AXE_SCRIPT')
  for path in (['index','explore','listing-field-scholarship','cms','contact','faq','login'] if axe else []):
   visit(path+'.html');page.add_script_tag(path=axe)
   findings=page.evaluate("async()=> (await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa']}})).violations.map(v=>[v.id,v.nodes.map(n=>n.target)])")
   assert not findings,(path,findings)
  for w in [390,768,1440]:
   page.set_viewport_size({'width':w,'height':960})
   for t in ['overview','listings','drafts','edit','taxonomy','media','review','users','settings']:
    visit('cms.html?tab='+t)
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"),(w,t,'CMS overflow')
  assert not errors,errors
  print('PASS: public routes at 390/768/1440, search/filter/sort, saved persistence, application, registration, contact, all CMS workflows, invalid storage, browser error checks.'); print('axe checks:', '7 pages passed' if axe else 'skipped')
finally:server.terminate();server.wait()
