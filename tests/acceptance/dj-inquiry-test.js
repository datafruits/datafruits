import { module, test } from 'qunit';
import { click, fillIn, find, visit } from '@ember/test-helpers';
import { setupApplicationTest } from 'ember-qunit';
import { setupMirage } from 'ember-cli-mirage/test-support';

module('Acceptance | DJ inquiry', function (hooks) {
  setupApplicationTest(hooks);
  setupMirage(hooks);

  test('Send saves one application and shows confirmation without reloading', async function (assert) {
    const applications = [];
    this.server.post('/host_applications.json', (_schema, request) => {
      const { data } = JSON.parse(request.requestBody);
      applications.push(data.attributes);
      return { data: { ...data, id: '1' } };
    });

    await visit('/dj-inquiry');
    await fillIn('#dj-form-email', 'dj@example.com');
    await fillIn('#dj-form-username', 'testdj');
    await fillIn('#dj-form-mix', 'https://example.com/mix');
    await fillIn('#dj-form-time', 'Sunday afternoons');

    const form = find('#dj-form-email').form;
    const send = form.querySelector('[type="submit"]');
    assert.dom(send).isDisabled();
    await click(form.querySelector('[type="checkbox"]'));
    await click(form.querySelector('[name="coc-checkbox"]'));
    assert.dom(send).isEnabled();

    form.addEventListener('submit', (event) => {
      assert.step('submit');
      assert.true(event.defaultPrevented, 'the form handler canceled browser navigation');
      // Keep a regression from navigating away from the test runner.
      event.preventDefault();
    }, { once: true });
    await click(send);

    assert.verifySteps(['submit']);
    assert.strictEqual(applications.length, 1);
    assert.strictEqual(applications[0]?.email, 'dj@example.com');
    assert.dom().includesText(this.owner.lookup('service:intl').t('djinquiry.thanks'));
  });
});
