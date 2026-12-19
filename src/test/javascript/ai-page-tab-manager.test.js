/**
 * @jest-environment jsdom
 */
const AIPageTabManager = require('../../main/webapp/javascript/widgets/editor/ai-page-tab-manager.js');

describe('AIPageTabManager', () => {
  beforeEach(() => {
    document.body.innerHTML = `
      <input id="ai-page-prompt" value="A modern product landing page">
      <input type="radio" name="ai-generation-mode" value="mockup" checked>
      <button id="ai-page-generate-btn">Generate</button>
      <p id="ai-page-status"></p>
    `;
    window.setPreviewState = jest.fn();
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ xml: '<page />', css: '.page { padding: 1rem; }' })
    });
  });

  afterEach(() => {
    delete window.setPreviewState;
    delete global.fetch;
  });

  test('applies the generated design only to in-memory editor state', async () => {
    const cssManager = {
      getCSS: jest.fn().mockReturnValue('body { color: navy; }'),
      setCSS: jest.fn()
    };
    const editor = {
      config: { token: 'token', aiPageGenerationEnabled: true },
      widgetRegistry: { getAICatalog: jest.fn().mockReturnValue([{ type: 'content', properties: [] }]) },
      getLayoutManager: jest.fn().mockReturnValue({ toXML: jest.fn().mockReturnValue('<page />') }),
      getCSSTabManager: jest.fn().mockReturnValue(cssManager),
      loadExistingLayout: jest.fn(),
      saveToHistory: jest.fn(),
      updateSaveIndicator: jest.fn(),
      save: jest.fn()
    };
    const manager = new AIPageTabManager(editor);
    manager.init();

    await manager.generate();

    expect(fetch).toHaveBeenCalledTimes(1);
    expect(fetch.mock.calls[0][0]).toBe('/json/aiPage');
    expect(editor.loadExistingLayout).toHaveBeenCalledWith('<page />');
    expect(cssManager.setCSS).toHaveBeenCalledWith('.page { padding: 1rem; }');
    expect(editor.save).not.toHaveBeenCalled();
    expect(window.setPreviewState).toHaveBeenCalledWith('preview', { refresh: true });
    expect(document.getElementById('ai-page-status').textContent).toContain('in memory');
  });
});
