chrome.action.onClicked.addListener((tab) => {
  if (tab.url && tab.url.includes("directory.churchofjesuschrist.org")) {
    chrome.scripting.executeScript({
      target: { tabId: tab.id },
      function: exportDirectory
    });
  }
});

function exportDirectory() {
  // Extract unit number from the current URL
  const match = window.location.href.match(/\/([0-9]{4,})/);
  if (!match) {
    alert("Unit number not found in the URL.");
    return;
  }
  
  const unitNumber = match[1];
  const apiUrl = `https://directory.churchofjesuschrist.org/api/v4/households?unit=${unitNumber}`;

  // Helper function to handle commas and quotes in CSV fields
  const escapeCSV = (val) => {
    if (val === null || val === undefined) return "";
    return `"${String(val).replace(/"/g, '""')}"`;
  };

  fetch(apiUrl)
    .then(response => {
      if (!response.ok) throw new Error(`HTTP status: ${response.status}`);
      return response.json();
    })
    .then(data => {
      const headers = [
        "name", "surname",
        "members/0/phone/number", "members/0/phone/e164", "members/0/email/email",
        "members/1/name", "members/1/displayName", "members/1/givenName", "members/1/surname",
        "members/1/phone/number", "members/1/phone/e164", "members/1/email/email"
      ];

      let csvContent = headers.join(",") + "\n";

      data.forEach(household => {
        const m0 = household.members?.[0] || {};
        const m1 = household.members?.[1] || {};

        const row = [
          escapeCSV(household.name),
          escapeCSV(household.surname),
          escapeCSV(m0.phone?.number),
          escapeCSV(m0.phone?.e164),
          escapeCSV(m0.email?.email),
          escapeCSV(m1.name),
          escapeCSV(m1.displayName),
          escapeCSV(m1.givenName),
          escapeCSV(m1.surname),
          escapeCSV(m1.phone?.number),
          escapeCSV(m1.phone?.e164),
          escapeCSV(m1.email?.email)
        ];
        
        csvContent += row.join(",") + "\n";
      });

      // Generate and download the CSV file
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.setAttribute("href", url);
      link.setAttribute("download", `directory_${unitNumber}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    })
    .catch(err => {
      console.error("Fetch error:", err);
      alert("Failed to retrieve directory data. Ensure you are authenticated on the site.");
    });
}
