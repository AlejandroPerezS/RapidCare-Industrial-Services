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

  const setHiddenValue = (form, name, value) => {
    let input = form.querySelector(`input[type="hidden"][name="${name}"]`);
    if (!input) {
      input = document.createElement('input');
      input.type = 'hidden';
      input.name = name;
      form.appendChild(input);
    }
    input.value = value;
  };

  document.querySelectorAll('form[data-formsubmit-form]').forEach(form => {
    const status = form.querySelector('[data-form-status]');
    const submit = form.querySelector('button[type="submit"]');
    const originalText = submit ? submit.textContent : '';
    const urlParams = new URLSearchParams(window.location.search);

    ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'].forEach(key => {
      const field = form.querySelector(`[name="${key}"]`);
      if (field) field.value = urlParams.get(key) || '';
    });

    if (urlParams.get('submitted') === '1') {
      form.reset();
      if (typeof form._showMultiStepSuccess === 'function') {
        form._showMultiStepSuccess();
      } else if (status) {
        status.className = 'form-status success';
        status.textContent = 'Request received. RapidCare will contact you shortly.';
      }

      const cleanUrl = new URL(window.location.href);
      cleanUrl.searchParams.delete('submitted');
      window.history.replaceState({}, '', cleanUrl.toString());
    }

    form.addEventListener('submit', event => {
      event.preventDefault();

      if (form.dataset.submitting === 'true') return;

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

      if (!form.checkValidity()) {
        form.reportValidity();
        return;
      }

      const honey = form.querySelector('[name="_honey"]');
      if (honey && honey.value) return;

      if (window.location.protocol === 'file:') {
        if (status) {
          status.classList.add('error');
          status.textContent = 'This form must be used through the live website or localhost, not by opening the HTML file directly.';
        }
        return;
      }

      const recipient = ['Uriahhrs', 'gmail.com'].join('@');
      const currentUrl = new URL(window.location.href);
      currentUrl.searchParams.delete('submitted');

      const returnUrl = new URL(currentUrl.toString());
      returnUrl.searchParams.set('submitted', '1');
      if (form.closest('#contact')) returnUrl.hash = 'contact';

      setHiddenValue(form, '_next', returnUrl.toString());
      setHiddenValue(form, '_url', currentUrl.toString());

      const email = form.querySelector('input[name="email"]');
      if (email && email.value.trim()) {
        setHiddenValue(form, '_replyto', email.value.trim());
      }

      // Use FormSubmit's standard browser POST instead of AJAX. This avoids
      // cross-origin fetch failures and lets FormSubmit display activation or
      // spam checks when required.
      form.action = `https://formsubmit.co/${recipient}`;
      form.method = 'POST';
      form.dataset.submitting = 'true';

      if (submit) {
        submit.disabled = true;
        submit.textContent = 'Sending…';
      }

      HTMLFormElement.prototype.submit.call(form);

      // Restores the button if navigation is interrupted by the browser.
      window.setTimeout(() => {
        form.dataset.submitting = 'false';
        if (submit) {
          submit.disabled = false;
          submit.textContent = originalText;
        }
      }, 8000);
    });
  });
})();
