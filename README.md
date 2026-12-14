# Formula Student Data Logger

A web-based data visualization tool for analyzing Formula Student car sensor data from CSV files recorded on SD cards.

## Features

- 📊 **Interactive Charts** - Visualize your data with Plotly.js charts featuring zoom, pan, and hover tooltips
- 📁 **CSV Upload** - Drag-and-drop or click to upload CSV files from your SD card
- 🔍 **Smart Column Detection** - Automatically detects common Formula Student data columns (Time, RPM, Speed, Throttle, Brake, Temperature)
- ⏱️ **Time Range Filtering** - Filter data by time range to focus on specific segments
- 📈 **Multiple Chart Views**:
  - RPM vs Time
  - Speed vs Time
  - Throttle & Brake overlay (dual y-axis)
  - Temperature vs Time
  - Any additional numeric columns

## Getting Started

### Prerequisites

- Node.js 16+ and npm/yarn/pnpm

### Installation

1. Install dependencies:
```bash
npm install
```

2. Start the development server:
```bash
npm run dev
```

3. Open your browser to the URL shown in the terminal (typically `http://localhost:5173`)

### Building for Production

```bash
npm run build
```

The built files will be in the `dist` directory.

## Usage

1. **Upload Data**: Click the upload area or drag-and-drop a CSV file from your SD card
2. **View Charts**: The app automatically detects columns and displays relevant charts
3. **Filter Time Range**: Use the time range selector to focus on specific time intervals
4. **Zoom & Pan**: Use Plotly's built-in tools to zoom and pan on any chart
5. **Reset**: Click "Reset" to return to the full time range

## CSV Format

The app supports flexible column naming. It will automatically detect columns with names like:

- **Time**: `Time`, `time`, `TIME`, `timestamp`, `Timestamp`
- **RPM**: `RPM`, `rpm`, `engine_rpm`, `engineRPM`
- **Speed**: `Speed`, `speed`, `velocity`, `kph`, `kmh`
- **Throttle**: `Throttle`, `throttle`, `throttle_pos`, `throttlePosition`
- **Brake**: `Brake`, `brake`, `brake_pressure`, `brakePressure`
- **Temperature**: `Temperature`, `temp`, `temp_engine`, `engineTemp`

### Sample Data

A sample CSV file (`sample_data.csv`) is included with realistic Formula Student sensor data for testing. It contains:
- 60 seconds of data at 10Hz (600 rows)
- Time, RPM, Speed, Throttle, Brake, and Temperature columns
- Simulated driving patterns including acceleration, braking, and cornering

## Tech Stack

- **React** - UI framework
- **Vite** - Build tool and dev server
- **Plotly.js** - Interactive charts
- **PapaParse** - CSV parsing
- **Tailwind CSS** - Styling

## Project Structure

```
FS_datalogger/
├── src/
│   ├── components/
│   │   ├── FileUpload.jsx      # File upload with drag-and-drop
│   │   ├── ChartContainer.jsx  # Plotly chart wrapper
│   │   └── TimeRangeSelector.jsx # Time range filter
│   ├── utils/
│   │   └── csvParser.js        # CSV parsing and column detection
│   ├── App.jsx                 # Main application component
│   └── main.jsx                # Entry point
├── sample_data.csv             # Sample test data
└── package.json
```

## Future Enhancements

- Compare multiple runs side-by-side
- Export charts as images
- Save sessions to browser storage
- Cloud upload for team collaboration
- Live data streaming from the car

## License

MIT
