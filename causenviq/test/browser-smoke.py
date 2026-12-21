from playwright.sync_api import sync_playwright
from pathlib import Path
import os
import tempfile
p=(Path(__file__).resolve().parents[1]/'Causenviq-Preview.html').as_uri()
shots=Path(tempfile.gettempdir())
binary=os.environ.get('CHROMIUM_PATH')
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=binary,headless=True,args=['--no-sandbox'])
 page=browser.new_page(viewport={'width':1280,'height':900},accept_downloads=True)
 errors=[]
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto(p)
 page.get_by_role('heading',name='Campus connectivity outage').wait_for()
 assert page.get_by_text('Configuration regression',exact=True).count()>=1
 page.screenshot(path=str(shots/'cvq-desktop.png'),full_page=True)
 page.locator('#scenario').select_option('campus')
 page.get_by_role('button',name='Evidence',exact=True).click()
 page.locator('#search').fill('CVQ-093')
 assert page.locator('.record').count()==1
 page.locator('[data-include="CVQ-093"]').uncheck()
 assert page.get_by_text('4/5',exact=True).count()==1
 page.locator('#search').fill('')
 page.locator('[data-include="CVQ-093"]').check()
 page.get_by_role('button',name='Hypotheses',exact=True).click()
 assert page.get_by_text('Supporting evidence',exact=True).count()==1
 page.get_by_role('button',name='Response plan',exact=True).click()
 for c in page.locator('[data-check]').all(): c.check()
 page.get_by_role('button',name='Handover',exact=True).click()
 page.locator('#approval').check()
 with page.expect_download() as d: page.get_by_role('button',name='Download .txt').click()
 assert d.value.suggested_filename.endswith('.txt')
 page.get_by_role('button',name='Record demo approval').click()
 assert page.get_by_text('Demo review recorded locally.',exact=False).count()==1
 page.locator('#scenario').select_option('identity')
 assert page.get_by_role('heading',name='Privileged authentication anomaly').count()==1
 page.locator('#scenario').select_option('dns')
 assert page.get_by_role('heading',name='Application access failure').count()==1
 page.set_viewport_size({'width':390,'height':844})
 page.locator('#scenario').select_option('campus')
 assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth'), 'mobile horizontal overflow'
 page.screenshot(path=str(shots/'cvq-mobile.png'),full_page=True)
 page.get_by_role('button',name='Hypotheses',exact=True).click()
 assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
 page.screenshot(path=str(shots/'cvq-hyp-mobile.png'),full_page=True)
 assert not errors, errors
 print('Browser checks passed: desktop/mobile, scenario changes, filter, exclusion, hypothesis, review, download, no page errors.')
 browser.close()
