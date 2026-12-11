async function initBookingForm() {
  // 1. Fetch Data from services.json
  try {
    const res = await fetch("services.json");
    const data = await res.json();

    const styleSelect = document.getElementById("styleSelect");
    const lengthSelect = document.getElementById("lengthSelect");

    // Populate Styles
    data.styles.forEach(style => {
      const option = document.createElement("option");
      option.value = style.id;
      option.textContent = style.name;
      styleSelect.appendChild(option);
    });

    // Populate Lengths
    data.lengths.forEach(length => {
      const option = document.createElement("option");
      option.value = length.toLowerCase().replace(" ", "-");
      option.textContent = length;
      lengthSelect.appendChild(option);
    });

  } catch (err) {
    console.error("Error loading services.json:", err);
  }

  // 2. Prevent the date picker from selecting past dates
  const dateInput = document.getElementById("appointmentDate");
  const today = new Date().toISOString().split("T")[0];
  dateInput.min = today;

  // 3. Handle Form Submission
  const form = document.getElementById("bookingForm");
  const successMessage = document.getElementById("successMessage");

   // 3. Handle Form Submission
  const form = document.getElementById("bookingForm");
  const successMessage = document.getElementById("successMessage");
  const submitBtn = form.querySelector('button[type="submit"]');

  // PASTE YOUR GOOGLE APPS SCRIPT URL HERE
  const SCRIPT_URL = "https://script.google.com/macros/s/AKfycbzw6h1i5Nsh8bhuXI45UWdik4mKvUcw_8qG6NJH_9vNGpXbhyp20_KwxDf3anWb8LF9bA/exec"; 

  form.addEventListener("submit", async (e) => {
    e.preventDefault(); // Stop page reload

    // Change button text to show loading
    const originalBtnText = submitBtn.textContent;
    submitBtn.textContent = "Sending...";
    submitBtn.disabled = true;

    // Gather data
    const formData = {
      name: document.getElementById("customerName").value,
      phone: document.getElementById("phoneNumber").value,
      date: document.getElementById("appointmentDate").value,
      time: document.getElementById("appointmentTime").value,
      style: document.getElementById("styleSelect").value,
      length: document.getElementById("lengthSelect").value,
      hairOption: document.querySelector('input[name="hairOption"]:checked').value
    };

    try {
      // Send data to Google Sheets
      const response = await fetch(SCRIPT_URL, {
        method: "POST",
        body: JSON.stringify(formData),
        headers: {
          "Content-Type": "text/plain;charset=utf-8", // Google Scripts requires text/plain to avoid CORS issues
        },
      });

      const result = await response.json();

      if (result.result === "success") {
        // Hide form, show success message
        form.style.display = "none";
        successMessage.style.display = "block";
        successMessage.scrollIntoView({ behavior: "smooth", block: "center" });
      } else {
        throw new Error("Failed to send");
      }
    } catch (error) {
      console.error("Error:", error);
      alert("Sorry, there was an error sending your request. Please try again or call the salon.");
      submitBtn.textContent = originalBtnText;
      submitBtn.disabled = false;
    }
  });
}

initBookingForm();
