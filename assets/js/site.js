(() => {
  const body = document.body;
  const toggle = document.querySelector('[data-menu-toggle]');
  const menu = document.querySelector('[data-menu]');

  if (toggle && menu) {
    toggle.addEventListener('click', () => {
      const open = body.classList.toggle('menu-open');
      toggle.setAttribute('aria-expanded', String(open));
    });
    menu.querySelectorAll('a').forEach(link => link.addEventListener('click', () => {
      body.classList.remove('menu-open');
      toggle.setAttribute('aria-expanded', 'false');
    }));
  }

  document.querySelectorAll('[data-multi-step-form]').forEach(form => {
    const steps = [...form.querySelectorAll('[data-form-step]')];
    const count = form.querySelector('[data-step-count]');
    const percent = form.querySelector('[data-step-percent]');
    const progress = form.querySelector('[data-step-progress]');
    const header = form.querySelector('.multi-step-header');
    const progressTrack = form.querySelector('.step-progress');
    const successPanel = form.querySelector('[data-multi-step-success]');
    let currentStep = 0;

    const validateStep = step => {
      const controls = [...step.querySelectorAll('input, select, textarea')].filter(control => !control.disabled);
      const requiredRadioNames = [...new Set(controls.filter(control => control.type === 'radio' && control.required).map(control => control.name))];

      for (const name of requiredRadioNames) {
        const group = controls.filter(control => control.type === 'radio' && control.name === name);
        if (!group.some(control => control.checked)) {
          group[0].reportValidity();
          group[0].focus();
          return false;
        }
      }

      for (const control of controls.filter(control => control.type !== 'radio')) {
        if (!control.checkValidity()) {
          control.reportValidity();
          control.focus();
          return false;
        }
      }
      return true;
    };

    const showStep = index => {
      currentStep = Math.max(0, Math.min(index, steps.length - 1));
      steps.forEach((step, stepIndex) => {
        const active = stepIndex === currentStep;
        step.classList.toggle('is-active', active);
        step.setAttribute('aria-hidden', String(!active));
      });

      const stepNumber = currentStep + 1;
      const stepPercent = Math.round((stepNumber / steps.length) * 100);
      if (count) count.textContent = `Question ${stepNumber} of ${steps.length}`;
      if (percent) percent.textContent = `${stepPercent}%`;
      if (progress) progress.style.width = `${stepPercent}%`;

      const firstControl = steps[currentStep].querySelector('input:checked, input:not([type="hidden"]), select, textarea');
      if (firstControl) window.setTimeout(() => firstControl.focus({ preventScroll: true }), 80);

      if (window.innerWidth <= 800) {
        form.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    };

    form.querySelectorAll('[data-step-next]').forEach(button => {
      button.addEventListener('click', () => {
        if (validateStep(steps[currentStep])) showStep(currentStep + 1);
      });
    });

    form.querySelectorAll('[data-step-back]').forEach(button => {
      button.addEventListener('click', () => showStep(currentStep - 1));
    });

    form.addEventListener('keydown', event => {
      if (event.key !== 'Enter' || event.shiftKey || event.target.tagName === 'TEXTAREA') return;
      const nextButton = steps[currentStep]?.querySelector('[data-step-next]');
      if (nextButton) {
        event.preventDefault();
        nextButton.click();
      }
    });

    form._showMultiStepSuccess = () => {
      steps.forEach(step => {
        step.classList.remove('is-active');
        step.setAttribute('aria-hidden', 'true');
      });
      if (header) header.hidden = true;
      if (progressTrack) progressTrack.hidden = true;
      if (successPanel) {
        successPanel.hidden = false;
        successPanel.focus({ preventScroll: true });
      }
    };

    form._resetMultiStep = () => {
      if (header) header.hidden = false;
      if (progressTrack) progressTrack.hidden = false;
      if (successPanel) successPanel.hidden = true;
      showStep(0);
    };

    showStep(0);
  });

  document.querySelectorAll('form[data-ajax-form]').forEach(form => {
    const status = form.querySelector('[data-form-status]');
    const submit = form.querySelector('button[type="submit"]');
    const originalText = submit ? submit.textContent : '';

    const urlParams = new URLSearchParams(window.location.search);
    ['utm_source','utm_medium','utm_campaign','utm_content','utm_term'].forEach(key => {
      const field = form.querySelector(`[name="${key}"]`);
      if (field) field.value = urlParams.get(key) || '';
    });

    form.addEventListener('submit', async event => {
      event.preventDefault();
      if (status) {
        status.className = 'form-status';
        status.textContent = '';
      }

      const serviceChecks = [...form.querySelectorAll('input[name="service_interest[]"]')];
      if (serviceChecks.length && !serviceChecks.some(input => input.checked)) {
        if (status) {
          status.classList.add('error');
          status.textContent = 'Select at least one service.';
        }
        serviceChecks[0].focus();
        return;
      }

      if (submit) {
        submit.disabled = true;
        submit.textContent = 'Sending…';
      }

      try {
        const formData = new FormData(form);
        const payload = {};

        for (const [key, value] of formData.entries()) {
          if (key === '_honey' && value) return;
          if (key in payload) {
            payload[key] = Array.isArray(payload[key])
              ? [...payload[key], value]
              : [payload[key], value];
          } else {
            payload[key] = value;
          }
        }

        Object.keys(payload).forEach(key => {
          if (Array.isArray(payload[key])) payload[key] = payload[key].join(', ');
        });

        // Kept out of the visible page. A static site cannot completely conceal
        // a form destination from someone inspecting its JavaScript source.
        const recipient = ['Uriahhrs', 'gmail.com'].join('@');
        const endpoint = `https://formsubmit.co/ajax/${recipient}`;
        const response = await fetch(endpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json'
          },
          body: JSON.stringify(payload)
        });
        const result = await response.json().catch(() => ({}));
        const submissionFailed =
          !response.ok ||
          result.success === false ||
          result.success === 'false';

        if (submissionFailed) {
          throw new Error(result.message || 'Unable to submit the form.');
        }

        form.reset();
        if (typeof form._showMultiStepSuccess === 'function') {
          form._showMultiStepSuccess();
        } else if (status) {
          status.classList.add('success');
          status.textContent = 'Request received. RapidCare will contact you shortly.';
        }
      } catch (error) {
        if (status) {
          status.classList.add('error');
          status.textContent = 'The form could not be sent. Call +1 (647) 914-7524 instead.';
        }
      } finally {
        if (submit) {
          submit.disabled = false;
          submit.textContent = originalText;
        }
      }
    });
  });
})();
