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

  form.addEventListener("submit", (e) => {
    e.preventDefault(); // Stop page reload

    // Gather data (In the next step, we will POST this to Google Sheets)
    const formData = {
      name: document.getElementById("customerName").value,
      phone: document.getElementById("phoneNumber").value,
      date: document.getElementById("appointmentDate").value,
      time: document.getElementById("appointmentTime").value,
      style: document.getElementById("styleSelect").value,
      length: document.getElementById("lengthSelect").value,
      hairOption: document.querySelector('input[name="hairOption"]:checked').value
    };

    console.log("Booking Request Data:", formData);

    // Hide form, show success message
    form.style.display = "none";
    successMessage.style.display = "block";
    
    // Scroll to top of success message
    successMessage.scrollIntoView({ behavior: "smooth", block: "center" });
  });
}

initBookingForm();
