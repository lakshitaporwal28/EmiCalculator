/**
 * EMI Calculator Application
 * Pure Vanilla JavaScript implementation for calculating Equated Monthly Instalments (EMI),
 * validating user inputs, and formatting results in Indian Rupees (INR).
 */

document.addEventListener("DOMContentLoaded", () => {
  // DOM Elements: Form & Inputs
  const emiForm = document.getElementById("emi-form");
  const loanAmountInput = document.getElementById("loan-amount");
  const interestRateInput = document.getElementById("interest-rate");
  const loanTenureInput = document.getElementById("loan-tenure");
  const resetBtn = document.getElementById("reset-btn");

  // DOM Elements: Error Displays
  const loanAmountError = document.getElementById("loan-amount-error");
  const interestRateError = document.getElementById("interest-rate-error");
  const loanTenureError = document.getElementById("loan-tenure-error");

  // DOM Elements: Result Displays
  const monthlyEmiEl = document.getElementById("monthly-emi");
  const tenureNoteEl = document.getElementById("tenure-note");
  const totalPrincipalEl = document.getElementById("total-principal");
  const totalInterestEl = document.getElementById("total-interest");
  const totalPaymentEl = document.getElementById("total-payment");
  const principalBarEl = document.getElementById("principal-bar");
  const interestBarEl = document.getElementById("interest-bar");
  const principalPercentEl = document.getElementById("principal-percent");
  const interestPercentEl = document.getElementById("interest-percent");

  // Indian Rupee formatter using the Indian numbering system (e.g. ₹1,00,000.00)
  const inrFormatter = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  /**
   * Formats a finite number as Indian Rupees.
   * Falls back to ₹0.00 if the value is not finite.
   */
  function formatCurrency(amount) {
    if (!Number.isFinite(amount)) {
      return inrFormatter.format(0);
    }
    return inrFormatter.format(amount);
  }

  /**
   * Displays an inline error message for a specific input field.
   */
  function setFieldError(inputEl, errorEl, message) {
    const wrapper = inputEl.closest(".input-wrapper");
    if (wrapper) {
      wrapper.classList.add("has-error");
    }
    inputEl.setAttribute("aria-invalid", "true");
    errorEl.textContent = message;
  }

  /**
   * Clears the inline error message and error styling for a specific input field.
   */
  function clearFieldError(inputEl, errorEl) {
    const wrapper = inputEl.closest(".input-wrapper");
    if (wrapper) {
      wrapper.classList.remove("has-error");
    }
    inputEl.removeAttribute("aria-invalid");
    errorEl.textContent = "";
  }

  /**
   * Validates all three loan inputs and returns parsed numeric values if valid.
   * Returns null if any field fails validation.
   */
  function validateInputs() {
    let isValid = true;

    const rawAmount = loanAmountInput.value.trim();
    const rawRate = interestRateInput.value.trim();
    const rawTenure = loanTenureInput.value.trim();

    const principal = Number(rawAmount);
    const annualRate = Number(rawRate);
    const tenureYears = Number(rawTenure);

    // Clear previous errors before re-validating
    clearFieldError(loanAmountInput, loanAmountError);
    clearFieldError(interestRateInput, interestRateError);
    clearFieldError(loanTenureInput, loanTenureError);

    // 1. Validate Loan Amount (> 0)
    if (rawAmount === "") {
      setFieldError(loanAmountInput, loanAmountError, "Please enter a loan amount.");
      isValid = false;
    } else if (!Number.isFinite(principal) || principal <= 0) {
      setFieldError(loanAmountInput, loanAmountError, "Loan amount must be greater than zero.");
      isValid = false;
    }

    // 2. Validate Annual Interest Rate (>= 0)
    if (rawRate === "") {
      setFieldError(interestRateInput, interestRateError, "Please enter an annual interest rate.");
      isValid = false;
    } else if (!Number.isFinite(annualRate) || annualRate < 0) {
      setFieldError(interestRateInput, interestRateError, "Interest rate cannot be negative.");
      isValid = false;
    }

    // 3. Validate Loan Tenure in Years (> 0)
    if (rawTenure === "") {
      setFieldError(loanTenureInput, loanTenureError, "Please enter a loan tenure in years.");
      isValid = false;
    } else if (!Number.isFinite(tenureYears) || tenureYears <= 0) {
      setFieldError(loanTenureInput, loanTenureError, "Loan tenure must be greater than zero.");
      isValid = false;
    }

    if (!isValid) {
      return null;
    }

    return { principal, annualRate, tenureYears };
  }

  /**
   * Calculates Monthly EMI, Total Interest Payable, and Total Payment.
   *
   * Standard EMI Formula:
   *   EMI = P * R * (1 + R)^N / ((1 + R)^N - 1)
   * Where:
   *   P = Principal loan amount
   *   R = Monthly interest rate (annualRate / 12 / 100)
   *   N = Total number of monthly instalments (tenureYears * 12)
   *
   * Special Case (0% Interest Rate):
   *   EMI = P / N
   */
  function calculateEMI(principal, annualRate, tenureYears) {
    const totalMonths = tenureYears * 12;
    let monthlyEmi;

    if (annualRate === 0) {
      // Zero-interest loan: principal is divided equally across all months
      monthlyEmi = principal / totalMonths;
    } else {
      const monthlyRate = annualRate / 12 / 100;
      const compoundFactor = Math.pow(1 + monthlyRate, totalMonths);
      monthlyEmi = (principal * monthlyRate * compoundFactor) / (compoundFactor - 1);
    }

    const totalPayment = monthlyEmi * totalMonths;
    // Clamp to 0 to guard against tiny floating-point negatives on 0% loans
    const totalInterest = Math.max(0, totalPayment - principal);

    return {
      monthlyEmi,
      totalPrincipal: principal,
      totalInterest,
      totalPayment,
      totalMonths,
    };
  }

  /**
   * Updates the DOM with formatted calculation results and visual breakdown ratio.
   */
  function renderResults(results) {
    monthlyEmiEl.textContent = formatCurrency(results.monthlyEmi);
    totalPrincipalEl.textContent = formatCurrency(results.totalPrincipal);
    totalInterestEl.textContent = formatCurrency(results.totalInterest);
    totalPaymentEl.textContent = formatCurrency(results.totalPayment);

    const formattedMonths = Number.isInteger(results.totalMonths)
      ? results.totalMonths
      : results.totalMonths.toFixed(1);
    tenureNoteEl.textContent = `Based on ${formattedMonths} monthly instalments`;

    // Update Principal vs Interest visual ratio bar
    const principalPct =
      results.totalPayment > 0 ? (results.totalPrincipal / results.totalPayment) * 100 : 100;
    const interestPct = Math.max(0, 100 - principalPct);

    principalBarEl.style.width = `${principalPct.toFixed(1)}%`;
    interestBarEl.style.width = `${interestPct.toFixed(1)}%`;
    principalPercentEl.textContent = `Principal: ${principalPct.toFixed(1)}%`;
    interestPercentEl.textContent = `Interest: ${interestPct.toFixed(1)}%`;
  }

  /**
   * Resets all inputs, validation errors, and calculated results to initial state.
   */
  function handleReset() {
    emiForm.reset();

    clearFieldError(loanAmountInput, loanAmountError);
    clearFieldError(interestRateInput, interestRateError);
    clearFieldError(loanTenureInput, loanTenureError);

    monthlyEmiEl.textContent = formatCurrency(0);
    totalPrincipalEl.textContent = formatCurrency(0);
    totalInterestEl.textContent = formatCurrency(0);
    totalPaymentEl.textContent = formatCurrency(0);
    tenureNoteEl.textContent = "Enter loan details and click Calculate EMI";

    principalBarEl.style.width = "100%";
    interestBarEl.style.width = "0%";
    principalPercentEl.textContent = "Principal: 0%";
    interestPercentEl.textContent = "Interest: 0%";

    loanAmountInput.focus();
  }

  /**
   * Handles form submission: validates inputs, computes EMI, and guards against overflow.
   */
  function handleFormSubmit(event) {
    event.preventDefault();

    const validated = validateInputs();
    if (!validated) {
      return;
    }

    const results = calculateEMI(
      validated.principal,
      validated.annualRate,
      validated.tenureYears
    );

    // Prevent NaN or Infinity from appearing if extreme values cause floating-point overflow
    if (
      !Number.isFinite(results.monthlyEmi) ||
      !Number.isFinite(results.totalPayment) ||
      !Number.isFinite(results.totalInterest)
    ) {
      setFieldError(
        interestRateInput,
        interestRateError,
        "Values are too large to calculate accurately. Please enter smaller numbers."
      );
      return;
    }

    renderResults(results);
  }

  // Event Listeners
  emiForm.addEventListener("submit", handleFormSubmit);
  resetBtn.addEventListener("click", handleReset);

  // Clear field-specific error as soon as the user modifies that input
  loanAmountInput.addEventListener("input", () => clearFieldError(loanAmountInput, loanAmountError));
  interestRateInput.addEventListener("input", () => clearFieldError(interestRateInput, interestRateError));
  loanTenureInput.addEventListener("input", () => clearFieldError(loanTenureInput, loanTenureError));
});
