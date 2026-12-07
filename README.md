
# ParkEase – Smart Parking Tracker

ParkEase is a simple and modern parking management web application that helps users track vehicle parking sessions, calculate parking charges, and maintain parking history.

It provides an easy way to organize parking details and monitor parking expenses without requiring a backend or database.

## Features

### Dashboard
- Total parking sessions
- Currently active parking sessions
- Total completed parking expenses
- Today's parking entries

### Vehicle Management
- Add vehicle details
- Store vehicle registration numbers
- Select vehicle type
- Record parking location
- Add floor and slot details
- Edit active parking records
- Delete parking records

### Parking Session Tracking
- Record parking entry date and time
- Record parking exit date and time
- Track active parking sessions
- Automatically calculate parking duration
- Complete parking sessions

### Parking Charge Calculation
- Set an hourly parking rate
- Automatically calculate parking duration
- Round partial hours up to the next full hour
- Calculate final parking charges
- Preview estimated charges before completing a session

### Search and Filters
- Search by vehicle name
- Search by registration number
- Search by parking location
- Filter by vehicle type
- Filter by parking location
- Filter history by session status

### Expense Management
- Total completed parking expenses
- Monthly parking expenses
- Average expense per completed session
- Location-wise expense breakdown

### Parking History
- View previous parking sessions
- View entry and exit details
- View parking duration
- View final charges
- Delete unwanted records

### CSV Export
- Download parking records
- Export vehicle and parking details
- Open exported records in spreadsheet applications

### Additional Features
- Responsive desktop and mobile design
- Modern dark dashboard interface
- Browser LocalStorage persistence
- No backend required

## Technologies Used

- HTML5
- CSS3
- JavaScript
- Browser LocalStorage

## Project Structure

```text
ParkEase/
│
├── index.html
├── style.css
├── script.js
└── README.md
```

## Getting Started

### 1. Clone the Repository

```bash
git clone https://github.com/YOUR-USERNAME/ParkEase.git
```

### 2. Open the Project

```bash
cd ParkEase
```

### 3. Run the Application

Open `index.html` in your browser.

You can also use the Live Server extension in Visual Studio Code.

## How Parking Charges Are Calculated

ParkEase uses the following formula:

```text
Parking Charge = Billable Hours × Hourly Rate
```

Example:

- Parking duration: 2 hours 20 minutes
- Hourly rate: ₹20
- Billable duration: 3 hours
- Final parking charge: ₹60

Partial hours are rounded up to the next full hour.

## GitHub Pages Deployment

1. Create a new public repository named `ParkEase`.
2. Upload all four project files directly into the repository root.
3. Open repository Settings.
4. Select Pages.
5. Choose Deploy from a branch.
6. Select the `main` branch.
7. Select `/(root)` as the folder.
8. Click Save.

Your application will be available at:

```text
https://YOUR-USERNAME.github.io/ParkEase/
```

## Data Storage and Privacy

ParkEase stores parking records in browser LocalStorage.

- No backend or external database is required.
- Data remains in the browser where it was created.
- Data does not automatically synchronize across devices.
- Clearing browser storage may permanently delete saved records.

## Important Notes

- Parking charges are calculated using the hourly rate entered by the user.
- Partial hours are rounded up.
- Monthly expenses are based on completed sessions whose exit date falls in the current month.
- Active parking charges are estimates until the session is completed.
- ParkEase is a personal parking tracker, not a live parking-slot availability system.

## Future Enhancements

- Multiple currency support
- Parking receipt generation
- QR-based vehicle identification
- Monthly expense charts
- Data backup and restore
- Printable parking receipts

## Author

**Dharshini Dhanushkodi**

GitHub: https://github.com/Dharshinidhanushkodi

## License

This project is available under the MIT License.
