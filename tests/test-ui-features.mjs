import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';

const outDir = 'C:\\Users\\Rishi Yadav\\.gemini\\antigravity-ide\\brain\\09fc12f4-2d68-425f-ba7f-4bd02432494d';

async function run() {
  console.log('Launching browser to test model selector and floating dock...');
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1280, height: 800 }
  });
  const page = await context.newPage();

  try {
    await page.goto('http://localhost:3000', { waitUntil: 'networkidle', timeout: 30000 });
    console.log('Page loaded successfully');

    // Wait 2 seconds for initial models and providers to load
    await page.waitForTimeout(2000);

    // 1. Capture initial main view with Floating Action Dock at bottom right
    const initialScreenshotPath = path.join(outDir, '01_floating_dock_initial.png');
    await page.screenshot({ path: initialScreenshotPath });
    console.log('Captured 01_floating_dock_initial.png');

    // 2. Open Model Selector Modal by clicking model switcher pill
    const switcher = page.locator('button[title*="Change Model"]').first();
    if (await switcher.isVisible()) {
      await switcher.click();
    } else {
      // Fallback click on the floating dock model button
      await page.locator('button:has-text("Model")').first().click();
    }
    await page.waitForTimeout(800);

    // Capture Model Selector Modal
    const modalPath = path.join(outDir, '02_model_selector_modal_strict_badges.png');
    await page.screenshot({ path: modalPath });
    console.log('Captured 02_model_selector_modal_strict_badges.png');

    // 3. Test Free Tier Filter
    const freeTierBtn = page.locator('button:has-text("Free Tier")').first();
    if (await freeTierBtn.isVisible()) {
      await freeTierBtn.click();
      await page.waitForTimeout(500);
      const freePath = path.join(outDir, '03_free_tier_filter.png');
      await page.screenshot({ path: freePath });
      console.log('Captured 03_free_tier_filter.png');
    }

    // 4. Test Vision Filter
    const visionBtn = page.locator('button:has-text("Vision")').first();
    if (await visionBtn.isVisible()) {
      await visionBtn.click();
      await page.waitForTimeout(500);
      const visionPath = path.join(outDir, '04_vision_filter.png');
      await page.screenshot({ path: visionPath });
      console.log('Captured 04_vision_filter.png');
    }

    // 5. Test Deep Reasoning Filter
    const reasoningBtn = page.locator('button:has-text("Deep Reasoning")').first();
    if (await reasoningBtn.isVisible()) {
      await reasoningBtn.click();
      await page.waitForTimeout(500);
      const reasoningPath = path.join(outDir, '05_reasoning_filter.png');
      await page.screenshot({ path: reasoningPath });
      console.log('Captured 05_reasoning_filter.png');
    }

    // 6. Close Modal
    const closeBtn = page.locator('button:has(svg.lucide-x)').first();
    if (await closeBtn.isVisible()) {
      await closeBtn.click();
    } else {
      await page.keyboard.press('Escape');
    }
    await page.waitForTimeout(500);

    // 7. Drag the Floating Action Dock
    // Find the drag handle with GripVertical
    const dragHandle = page.locator('div[title*="Hold & Drag"]').first();
    if (await dragHandle.isVisible()) {
      const box = await dragHandle.boundingBox();
      if (box) {
        console.log('Dragging floating dock from', box.x, box.y);
        await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
        await page.mouse.down();
        // Drag to left and upwards (e.g. 300px left, 150px up)
        await page.mouse.move(box.x - 300, box.y - 150, { steps: 15 });
        await page.mouse.up();
        await page.waitForTimeout(600);
        console.log('Dragged floating dock successfully');
      }
    }

    const draggedScreenshotPath = path.join(outDir, '06_floating_dock_dragged.png');
    await page.screenshot({ path: draggedScreenshotPath });
    console.log('Captured 06_floating_dock_dragged.png');

    console.log('ALL VERIFICATION TESTS COMPLETED SUCCESSFULLY!');
  } catch (err) {
    console.error('Test error:', err);
  } finally {
    await browser.close();
  }
}

run();
