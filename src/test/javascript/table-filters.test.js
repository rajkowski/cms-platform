const fs = require('node:fs');
const path = require('node:path');

const script = fs.readFileSync(path.resolve(__dirname, '../../main/webapp/javascript/table-filters.js'), 'utf8');

beforeEach(() => {
  window.eval(script);
});

afterEach(() => {
  document.body.innerHTML = '';
});

test('attaches filters to a platform content table with five body rows', () => {
  document.body.innerHTML = `
    <div class="platform-content-container">
      <div class="platform-content">
        <table>
          <thead>
            <tr>
              <th>Title 1</th>
              <th>Number 1</th>
            </tr>
          </thead>
          <tbody>
            <tr><td>Abc</td><td>1</td></tr>
            <tr><td>Def</td><td>2</td></tr>
            <tr><td>Ghi</td><td>3</td></tr>
            <tr><td>ZZZ</td><td>4</td></tr>
            <tr><td>ZZZZ</td><td>5</td></tr>
          </tbody>
        </table>
      </div>
    </div>
  `;

  window.initTableFilters(document);

  expect(document.querySelectorAll('.table-filter-trigger')).toHaveLength(1);
  expect(document.querySelectorAll('.table-filter-control')).toHaveLength(2);
});

test('does not attach filters to a table with fewer than five body rows', () => {
  document.body.innerHTML = `
    <div class="platform-content">
      <table>
        <thead><tr><th>Title</th></tr></thead>
        <tbody>
          <tr><td>One</td></tr>
          <tr><td>Two</td></tr>
          <tr><td>Three</td></tr>
          <tr><td>Four</td></tr>
        </tbody>
      </table>
    </div>
  `;

  window.initTableFilters(document);

  expect(document.querySelector('.table-filter-trigger')).toBeNull();
});

test('sorts filter values numerically when all values are numbers', () => {
  document.body.innerHTML = `
    <div class="platform-content">
      <table>
        <thead><tr><th>Number</th></tr></thead>
        <tbody>
          <tr><td>100</td></tr>
          <tr><td>2</td></tr>
          <tr><td>10</td></tr>
          <tr><td>1</td></tr>
          <tr><td>20</td></tr>
        </tbody>
      </table>
    </div>
  `;

  window.initTableFilters(document);

  const optionValues = Array.from(document.querySelectorAll('.table-filter-control option'))
    .slice(1)
    .map((option) => option.value);
  expect(optionValues).toEqual(['1', '2', '10', '20', '100']);
});

test('retains lexical sorting when a filter contains non-numeric values', () => {
  document.body.innerHTML = `
    <div class="platform-content">
      <table>
        <thead><tr><th>Value</th></tr></thead>
        <tbody>
          <tr><td>10</td></tr>
          <tr><td>2</td></tr>
          <tr><td>Unknown</td></tr>
          <tr><td>1</td></tr>
          <tr><td>20</td></tr>
        </tbody>
      </table>
    </div>
  `;

  window.initTableFilters(document);

  const optionValues = Array.from(document.querySelectorAll('.table-filter-control option'))
    .slice(1)
    .map((option) => option.value);
  expect(optionValues).toEqual(['1', '10', '2', '20', 'Unknown']);
});
