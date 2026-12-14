import Papa from 'papaparse';

/**
 * Normalizes column names to handle variations
 */
const normalizeColumnName = (name) => {
  if (!name) return '';
  return name.trim().toLowerCase().replace(/[_\s-]/g, '');
};

/**
 * Detects column types based on common Formula Student naming patterns
 */
const detectColumnType = (columnName) => {
  const normalized = normalizeColumnName(columnName);
  
  // Time column variations
  if (normalized.match(/^(time|timestamp|t)$/)) {
    return 'time';
  }
  
  // Lap distance variations
  if (normalized.match(/^(lapdistance|lap_distance|distance|dist|lapdist)$/)) {
    return 'lapDistance';
  }
  
  // RPM variations
  if (normalized.match(/^(rpm|enginerpm|engine_rpm)$/)) {
    return 'rpm';
  }
  
  // Speed variations
  if (normalized.match(/^(speed|velocity|kph|kmh|km\/h|vel)$/)) {
    return 'speed';
  }
  
  // Throttle variations
  if (normalized.match(/^(throttle|throttlepos|throttle_position|throttleposition)$/)) {
    return 'throttle';
  }
  
  // Brake variations
  if (normalized.match(/^(brake|brakepressure|brake_pressure|brakepos|brake_position|brakeon)$/)) {
    return 'brake';
  }
  
  // Longitudinal acceleration variations
  if (normalized.match(/^(lonacc|lon_acc|longitudinalacc|longitudinal_acc|longacc)$/)) {
    return 'lonAcc';
  }
  
  // Lateral acceleration variations
  if (normalized.match(/^(latacc|lat_acc|lateralacc|lateral_acc)$/)) {
    return 'latAcc';
  }
  
  // Gear variations
  if (normalized.match(/^(gear|gearp)$/)) {
    return 'gear';
  }
  
  // DRS variations
  if (normalized.match(/^(drs)$/)) {
    return 'drs';
  }
  
  // Lap variations
  if (normalized.match(/^(lap|lapnumber|lap_number)$/)) {
    return 'lap';
  }
  
  // Compound variations
  if (normalized.match(/^(compound|tyrecompound|tyre_compound)$/)) {
    return 'compound';
  }
  
  // Tyre age variations
  if (normalized.match(/^(tyreage|tyre_age|tireage|tire_age)$/)) {
    return 'tyreAge';
  }
  
  // Temperature variations
  if (normalized.match(/^(temp|temperature|enginetemp|engine_temp|coolanttemp|coolant_temp)$/)) {
    return 'temperature';
  }
  
  return null;
};

/**
 * Checks if a value is numeric
 */
const isNumeric = (value) => {
  if (value === null || value === undefined || value === '') return false;
  return !isNaN(value) && !isNaN(parseFloat(value));
};

const getEmptyDetectedColumns = () => ({
  time: null,
  lapDistance: null,
  rpm: null,
  speed: null,
  throttle: null,
  brake: null,
  lonAcc: null,
  latAcc: null,
  gear: null,
  drs: null,
  lap: null,
  compound: null,
  tyreAge: null,
  temperature: null,
});

const addDerivedMetrics = (data, detectedColumns) => {
  if (!data.length) return detectedColumns;
  const updated = { ...detectedColumns };
  const speedCol = detectedColumns.speed;
  const timeCol = detectedColumns.time;

  if (speedCol) {
    const maxSpeed = Math.max(...data.map(row => row[speedCol] || 0));
    const deltaKey = '__deltaSpeed';
    const avgKey = '__rollingSpeed';

    let rollingSum = 0;
    const window = 10;

    data.forEach((row, idx) => {
      const speed = row[speedCol];
      row[deltaKey] = typeof speed === 'number' ? speed - maxSpeed : null;

      if (typeof speed === 'number') {
        rollingSum += speed;
      }
      if (idx >= window && typeof data[idx - window][speedCol] === 'number') {
        rollingSum -= data[idx - window][speedCol];
      }
      const divisor = Math.min(window, idx + 1);
      row[avgKey] = divisor > 0 ? rollingSum / divisor : null;
    });

    updated.deltaSpeed = deltaKey;
    updated.rollingSpeed = avgKey;
  }

  if (speedCol && timeCol) {
    const accelKey = '__derivedLonAcc';
    for (let i = 1; i < data.length; i++) {
      const prev = data[i - 1];
      const curr = data[i];
      const dt = curr[timeCol] - prev[timeCol];
      const ds = curr[speedCol] - prev[speedCol];
      curr[accelKey] = dt > 0 ? (ds / 3.6) / dt : null; // convert km/h diff to m/s^2
    }
    data[0][accelKey] = null;
    updated.derivedLonAcc = accelKey;
  }

  return updated;
};

/**
 * Parses CSV file and returns structured data
 */
export const parseCSV = async (file) => {
  const csvText = await file.text();

  return new Promise((resolve, reject) => {
    Papa.parse(csvText, {
      worker: false,
      header: true,
      skipEmptyLines: true,
      dynamicTyping: false, // We'll handle typing ourselves
      complete: (results) => {
        try {
          if (results.errors.length > 0 && results.errors.some(e => e.type === 'Delimiter')) {
            reject(new Error('Invalid CSV format. Please check file structure.'));
            return;
          }

          const rawData = results.data;
          if (!rawData.length) {
            reject(new Error('CSV file is empty or has no valid data rows.'));
            return;
          }

          const headers = results.meta.fields || [];
          if (!headers.length) {
            reject(new Error('CSV file has no headers.'));
            return;
          }

          // Detect column types
          const columnMap = {};
          const detectedColumns = getEmptyDetectedColumns();

          headers.forEach((header) => {
            const type = detectColumnType(header);
            if (type && !detectedColumns[type]) {
              detectedColumns[type] = header;
              columnMap[header] = type;
            }
          });

          // If no time or lapDistance column detected, try to find first numeric column or use index
          if (!detectedColumns.time && !detectedColumns.lapDistance) {
            const firstNumericCol = headers.find(h => {
              const sampleValue = rawData[0]?.[h];
              return isNumeric(sampleValue);
            });
            if (firstNumericCol) {
              detectedColumns.time = firstNumericCol;
              columnMap[firstNumericCol] = 'time';
            }
          }

          // Parse and clean data
          const parsedData = rawData.map((row, index) => {
            const parsedRow = { _index: index };
            
            headers.forEach((header) => {
              const value = row[header];
              const columnType = columnMap[header] || 'other';
              
              if (value === null || value === undefined || value === '') {
                parsedRow[header] = null;
              } else if (columnType === 'time' || isNumeric(value)) {
                parsedRow[header] = parseFloat(value);
              } else {
                parsedRow[header] = value;
              }
            });
            
            return parsedRow;
          }).filter(row => {
            // Filter out rows where all values are null or empty
            return headers.some(header => row[header] !== null && row[header] !== '');
          });

          const enrichedDetectedColumns = addDerivedMetrics(parsedData, detectedColumns);

          resolve({
            data: parsedData,
            columns: headers,
            detectedColumns: enrichedDetectedColumns,
            columnMap,
            rowCount: parsedData.length,
            columnCount: headers.length,
          });
        } catch (error) {
          reject(new Error(`Error parsing CSV: ${error.message}`));
        }
      },
      error: (error) => {
        reject(new Error(`Failed to parse CSV file: ${error.message}`));
      },
    });
  });
};

/**
 * Filters data by time range
 */
export const filterByTimeRange = (data, timeColumn, minTime, maxTime) => {
  if (!timeColumn || !data || data.length === 0) return data;
  
  return data.filter(row => {
    const timeValue = row[timeColumn];
    if (timeValue === null || timeValue === undefined) return false;
    return timeValue >= minTime && timeValue <= maxTime;
  });
};

/**
 * Gets the time range from data
 */
export const getTimeRange = (data, timeColumn) => {
  if (!timeColumn || !data || data.length === 0) {
    return { min: 0, max: 0 };
  }

  const timeValues = data
    .map(row => row[timeColumn])
    .filter(val => val !== null && val !== undefined && !isNaN(val));

  if (timeValues.length === 0) {
    return { min: 0, max: 0 };
  }

  return {
    min: Math.min(...timeValues),
    max: Math.max(...timeValues),
  };
};

/**
 * Gets the data range for a column (for auto-scaling)
 */
export const getDataRange = (data, column, xRange = null, xAxisColumn = null) => {
  if (!column || !data || data.length === 0) {
    return { min: 0, max: 1 };
  }

  let filteredData = data;
  if (xRange && xAxisColumn) {
    filteredData = data.filter(row => {
      const xValue = row[xAxisColumn];
      return xValue !== null && xValue !== undefined && 
             xValue >= xRange.min && xValue <= xRange.max;
    });
  }

  const values = filteredData
    .map(row => row[column])
    .filter(val => val !== null && val !== undefined && !isNaN(val) && typeof val === 'number');

  if (values.length === 0) {
    return { min: 0, max: 1 };
  }

  const min = Math.min(...values);
  const max = Math.max(...values);
  
  // Add padding (10% on each side)
  const padding = (max - min) * 0.1 || 1;
  
  return {
    min: min - padding,
    max: max + padding,
  };
};
