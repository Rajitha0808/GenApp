'use client';

import React, { useState, useCallback } from 'react';

export interface FieldMapping {
  csvColumn: string;
  tableField: string;
  fieldType: string;
  required: boolean;
}

export interface CsvImportProps {
  tableName?: string;
  onImportComplete?: (result: any) => void;
  className?: string;
}

export const CsvImport: React.FC<CsvImportProps> = ({
  tableName,
  onImportComplete,
  className = '',
}) => {
  const [step, setStep] = useState<'upload' | 'mapping' | 'preview' | 'importing' | 'complete'>('upload');
  const [csvData, setCsvData] = useState<any>(null);
  const [tables, setTables] = useState<any[]>([]);
  const [selectedTable, setSelectedTable] = useState<string>(tableName || '');
  const [fieldMappings, setFieldMappings] = useState<FieldMapping[]>([]);
  const [importResult, setImportResult] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);

  // Fetch available tables on mount
  React.useEffect(() => {
    fetchTables();
  }, []);

  const fetchTables = async () => {
    try {
      const response = await fetch('/api/csv/tables');
      const data = await response.json();
      if (data.success) {
        setTables(data.data.tables);
      }
    } catch (error) {
      console.error('Failed to fetch tables:', error);
    }
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.name.toLowerCase().endsWith('.csv') && !file.name.toLowerCase().endsWith('.txt')) {
      setError('Please upload a CSV file (.csv or .txt)');
      return;
    }

    // Validate file size (50MB limit)
    if (file.size > 50 * 1024 * 1024) {
      setError('File size must be less than 50MB');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.append('csvFile', file);

      const response = await fetch('/api/csv/upload', {
        method: 'POST',
        body: formData,
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
        },
      });

      const data = await response.json();

      if (data.success) {
        setCsvData(data.data);
        setStep('mapping');
        
        // Auto-generate field mappings if table is selected
        if (selectedTable) {
          await generateFieldMappings(data.data.headers, selectedTable);
        }
      } else {
        setError(data.error?.message || 'Failed to upload CSV file');
      }
    } catch (error) {
      setError('Failed to upload CSV file');
      console.error('Upload error:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const generateFieldMappings = async (headers: string[], tableName: string) => {
    try {
      const response = await fetch('/api/csv/mapping', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify({ headers, tableName }),
      });

      const data = await response.json();

      if (data.success) {
        setFieldMappings(data.data.fieldMappings);
      }
    } catch (error) {
      console.error('Failed to generate field mappings:', error);
    }
  };

  const handleTableChange = async (tableName: string) => {
    setSelectedTable(tableName);
    
    if (csvData) {
      await generateFieldMappings(csvData.headers, tableName);
    }
  };

  const handleFieldMappingChange = (index: number, field: string) => {
    const newMappings = [...fieldMappings];
    newMappings[index].tableField = field;
    setFieldMappings(newMappings);
  };

  const validateMappings = (): boolean => {
    const requiredMappings = fieldMappings.filter(m => m.required);
    const mappedRequired = requiredMappings.filter(m => m.tableField !== '');
    
    if (mappedRequired.length !== requiredMappings.length) {
      setError('Please map all required fields');
      return false;
    }

    return true;
  };

  const handlePreview = async () => {
    if (!validateMappings()) return;

    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/csv/preview', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify({
          tableName: selectedTable,
          csvData,
          fieldMappings,
        }),
      });

      const data = await response.json();

      if (data.success) {
        setImportResult(data.data);
        setStep('preview');
      } else {
        setError(data.error?.message || 'Failed to preview import');
      }
    } catch (error) {
      setError('Failed to preview import');
      console.error('Preview error:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleImport = async () => {
    if (!validateMappings()) return;

    setIsLoading(true);
    setError(null);
    setStep('importing');
    setProgress(0);

    try {
      const response = await fetch('/api/csv/import', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify({
          tableName: selectedTable,
          csvData,
          fieldMappings,
          options: {
            batchSize: 100,
            dryRun: false,
          },
        }),
      });

      const data = await response.json();

      if (data.success) {
        setImportResult(data.data);
        setStep('complete');
        onImportComplete?.(data.data);
      } else {
        setImportResult(data.data);
        setStep('complete');
      }
    } catch (error) {
      setError('Failed to import data');
      console.error('Import error:', error);
      setStep('preview');
    } finally {
      setIsLoading(false);
    }
  };

  const resetImport = () => {
    setStep('upload');
    setCsvData(null);
    setSelectedTable(tableName || '');
    setFieldMappings([]);
    setImportResult(null);
    setError(null);
    setProgress(0);
    
    // Reset file input
    const fileInput = document.getElementById('csv-file-input') as HTMLInputElement;
    if (fileInput) {
      fileInput.value = '';
    }
  };

  const renderUploadStep = () => (
    <div className="space-y-6">
      <div className="text-center">
        <div className="mb-4">
          <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
          </svg>
        </div>
        
        <h3 className="text-lg font-medium text-gray-900 mb-2">Upload CSV File</h3>
        <p className="text-sm text-gray-600 mb-6">
          Select a CSV file to import data into your database
        </p>
      </div>

      <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-gray-400 transition-colors">
        <input
          id="csv-file-input"
          type="file"
          accept=".csv,.txt"
          onChange={handleFileUpload}
          className="hidden"
          disabled={isLoading}
        />
        
        <label
          htmlFor="csv-file-input"
          className="cursor-pointer inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500"
        >
          {isLoading ? 'Uploading...' : 'Choose File'}
        </label>
        
        <p className="mt-2 text-xs text-gray-500">
          CSV files up to 50MB
        </p>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-md p-4">
          <div className="flex">
            <div className="flex-shrink-0">
              <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="ml-3">
              <h3 className="text-sm font-medium text-red-800">Upload Error</h3>
              <p className="mt-1 text-sm text-red-700">{error}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );

  const renderMappingStep = () => (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-medium text-gray-900 mb-4">Map CSV Fields to Table Columns</h3>
        
        <div className="mb-4">
          <label htmlFor="table-select" className="block text-sm font-medium text-gray-700 mb-2">
            Target Table
          </label>
          <select
            id="table-select"
            value={selectedTable}
            onChange={(e) => handleTableChange(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
          >
            <option value="">Select a table</option>
            {tables.map(table => (
              <option key={table.name} value={table.name}>
                {table.displayName} - {table.description}
              </option>
            ))}
          </select>
        </div>
      </div>

      {csvData && (
        <div className="bg-gray-50 rounded-lg p-4">
          <h4 className="text-sm font-medium text-gray-900 mb-2">CSV Preview</h4>
          <div className="text-xs text-gray-600">
            <p>Headers: {csvData.headers.join(', ')}</p>
            <p>Total Rows: {csvData.totalRows}</p>
          </div>
        </div>
      )}

      {fieldMappings.length > 0 && (
        <div className="space-y-4">
          <h4 className="text-sm font-medium text-gray-900">Field Mappings</h4>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    CSV Column
                  </th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Table Field
                  </th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Type
                  </th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Required
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {fieldMappings.map((mapping, index) => (
                  <tr key={index}>
                    <td className="px-4 py-2 text-sm text-gray-900">
                      {mapping.csvColumn}
                    </td>
                    <td className="px-4 py-2">
                      <select
                        value={mapping.tableField}
                        onChange={(e) => handleFieldMappingChange(index, e.target.value)}
                        className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-primary-500"
                      >
                        <option value="">-- Skip Column --</option>
                        {tables.find(t => t.name === selectedTable)?.fields?.map((field: any) => (
                          <option key={field.name} value={field.name}>
                            {field.name} ({field.type})
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-2 text-sm text-gray-600">
                      {mapping.fieldType}
                    </td>
                    <td className="px-4 py-2">
                      {mapping.required ? (
                        <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-red-100 text-red-800">
                          Required
                        </span>
                      ) : (
                        <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-gray-100 text-gray-800">
                          Optional
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="flex justify-between">
        <button
          onClick={resetImport}
          className="px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
        >
          Start Over
        </button>
        
        <div className="space-x-3">
          <button
            onClick={handlePreview}
            disabled={isLoading || !selectedTable}
            className="px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50"
          >
            Preview Import
          </button>
          
          <button
            onClick={handleImport}
            disabled={isLoading || !selectedTable}
            className="px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-primary-600 hover:bg-primary-700 disabled:opacity-50"
          >
            {isLoading ? 'Processing...' : 'Import Now'}
          </button>
        </div>
      </div>
    </div>
  );

  const renderPreviewStep = () => (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-medium text-gray-900 mb-4">Import Preview</h3>
        
        {importResult && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="bg-blue-50 rounded-lg p-4">
                <div className="text-2xl font-bold text-blue-900">{importResult.totalRows}</div>
                <div className="text-sm text-blue-700">Total Rows</div>
              </div>
              
              <div className="bg-green-50 rounded-lg p-4">
                <div className="text-2xl font-bold text-green-900">{importResult.potentialImports}</div>
                <div className="text-sm text-green-700">Will Import</div>
              </div>
              
              <div className="bg-yellow-50 rounded-lg p-4">
                <div className="text-2xl font-bold text-yellow-900">{importResult.potentialErrors}</div>
                <div className="text-sm text-yellow-700">Will Fail</div>
              </div>
              
              <div className="bg-gray-50 rounded-lg p-4">
                <div className="text-2xl font-bold text-gray-900">{importResult.potentialDuplicates}</div>
                <div className="text-sm text-gray-700">Duplicates</div>
              </div>
            </div>

            {importResult.errors.length > 0 && (
              <div className="bg-red-50 border border-red-200 rounded-md p-4">
                <h4 className="text-sm font-medium text-red-800 mb-2">Potential Errors</h4>
                <ul className="text-sm text-red-700 space-y-1">
                  {importResult.errors.slice(0, 5).map((error: string, index: number) => (
                    <li key={index}>{error}</li>
                  ))}
                  {importResult.errors.length > 5 && (
                    <li>... and {importResult.errors.length - 5} more</li>
                  )}
                </ul>
              </div>
            )}

            {importResult.warnings.length > 0 && (
              <div className="bg-yellow-50 border border-yellow-200 rounded-md p-4">
                <h4 className="text-sm font-medium text-yellow-800 mb-2">Warnings</h4>
                <ul className="text-sm text-yellow-700 space-y-1">
                  {importResult.warnings.slice(0, 5).map((warning: string, index: number) => (
                    <li key={index}>{warning}</li>
                  ))}
                  {importResult.warnings.length > 5 && (
                    <li>... and {importResult.warnings.length - 5} more</li>
                  )}
                </ul>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="flex justify-between">
        <button
          onClick={() => setStep('mapping')}
          className="px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
        >
          Back to Mapping
        </button>
        
        <button
          onClick={handleImport}
          disabled={isLoading}
          className="px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-primary-600 hover:bg-primary-700 disabled:opacity-50"
        >
          {isLoading ? 'Importing...' : 'Confirm Import'}
        </button>
      </div>
    </div>
  );

  const renderImportingStep = () => (
    <div className="space-y-6">
      <div className="text-center">
        <div className="mb-4">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto"></div>
        </div>
        
        <h3 className="text-lg font-medium text-gray-900 mb-2">Importing Data</h3>
        <p className="text-sm text-gray-600 mb-6">
          Please wait while we import your data...
        </p>
        
        <div className="w-full bg-gray-200 rounded-full h-2">
          <div
            className="bg-primary-600 h-2 rounded-full transition-all duration-300"
            style={{ width: `${progress}%` }}
          ></div>
        </div>
        
        <p className="mt-2 text-sm text-gray-600">{progress}% Complete</p>
      </div>
    </div>
  );

  const renderCompleteStep = () => (
    <div className="space-y-6">
      <div className="text-center">
        {importResult?.importedRows > 0 ? (
          <div className="mb-4">
            <svg className="mx-auto h-12 w-12 text-green-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
            </svg>
          </div>
        ) : (
          <div className="mb-4">
            <svg className="mx-auto h-12 w-12 text-yellow-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path fillRule="evenodd" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 15.5c-.77.833.192 2.5 1.732 2.5z" clipRule="evenodd" />
            </svg>
          </div>
        )}
        
        <h3 className="text-lg font-medium text-gray-900 mb-4">
          {importResult?.importedRows > 0 ? 'Import Completed' : 'Import Completed with Issues'}
        </h3>
        
        {importResult && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="bg-blue-50 rounded-lg p-4">
                <div className="text-2xl font-bold text-blue-900">{importResult.totalRows}</div>
                <div className="text-sm text-blue-700">Total Rows</div>
              </div>
              
              <div className="bg-green-50 rounded-lg p-4">
                <div className="text-2xl font-bold text-green-900">{importResult.importedRows}</div>
                <div className="text-sm text-green-700">Imported</div>
              </div>
              
              <div className="bg-red-50 rounded-lg p-4">
                <div className="text-2xl font-bold text-red-900">{importResult.failedRows}</div>
                <div className="text-sm text-red-700">Failed</div>
              </div>
              
              <div className="bg-yellow-50 rounded-lg p-4">
                <div className="text-2xl font-bold text-yellow-900">{importResult.duplicates}</div>
                <div className="text-sm text-yellow-700">Duplicates</div>
              </div>
            </div>

            {importResult.errors.length > 0 && (
              <div className="bg-red-50 border border-red-200 rounded-md p-4 text-left">
                <h4 className="text-sm font-medium text-red-800 mb-2">Import Errors</h4>
                <ul className="text-sm text-red-700 space-y-1">
                  {importResult.errors.slice(0, 10).map((error: string, index: number) => (
                    <li key={index}>{error}</li>
                  ))}
                  {importResult.errors.length > 10 && (
                    <li>... and {importResult.errors.length - 10} more</li>
                  )}
                </ul>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="flex justify-center">
        <button
          onClick={resetImport}
          className="px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
        >
          Import Another File
        </button>
      </div>
    </div>
  );

  return (
    <div className={`bg-white shadow-sm rounded-lg border border-gray-200 ${className}`}>
      <div className="px-4 py-5 sm:p-6">
        {step === 'upload' && renderUploadStep()}
        {step === 'mapping' && renderMappingStep()}
        {step === 'preview' && renderPreviewStep()}
        {step === 'importing' && renderImportingStep()}
        {step === 'complete' && renderCompleteStep()}
      </div>
    </div>
  );
};
