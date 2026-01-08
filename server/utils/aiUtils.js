// AI utilities for document processing

// Mock implementation for development
const performAISummarization = async (documentText, docType, language) => {
  console.log(`Performing AI summarization for ${docType} document in ${language}`);

  // Simulate AI processing delay
  await new Promise(resolve => setTimeout(resolve, 2000));

  // Return mock data based on document type
  const mockSummaries = {
    rental: {
      summary: {
        tl_dr: `This is a rental agreement for property located at [ADDRESS]. The lease term is [DURATION] starting from [START_DATE]. Monthly rent is set at [RENT_AMOUNT] with a security deposit of [DEPOSIT_AMOUNT]. Both landlord and tenant have agreed to the terms outlined in this contract.`,
        bullets: [
          "Lease term: [DURATION] starting [START_DATE]",
          "Monthly rent: [RENT_AMOUNT]",
          "Security deposit: [DEPOSIT_AMOUNT]",
          "Property address: [ADDRESS]"
        ],
        fullText: `RENTAL AGREEMENT

This Rental Agreement is made between [LANDLORD_NAME] (Landlord) and [TENANT_NAME] (Tenant) for the property located at [ADDRESS].

1. TERM: The lease term is [DURATION] beginning on [START_DATE].
2. RENT: Monthly rent is [RENT_AMOUNT], due on the [DAY] of each month.
3. DEPOSIT: Tenant has paid a security deposit of [DEPOSIT_AMOUNT].
4. UTILITIES: [UTILITY_RESPONSIBILITIES]
5. MAINTENANCE: Landlord is responsible for structural repairs.

Both parties agree to the terms and conditions outlined above.`
      },
      clauses: [
        { type: "term", content: "Lease term is [DURATION] starting [START_DATE]" },
        { type: "payment", content: "Monthly rent of [RENT_AMOUNT] due on [DAY] of each month" },
        { type: "deposit", content: "Security deposit of [DEPOSIT_AMOUNT] paid" }
      ],
      pictogramJson: null,
      pictogramSvgUrl: "https://api.dicebear.com/7.x/icons/svg?seed=rental&backgroundColor=ffd5dc"
    },
    'bank-loan': {
      summary: {
        tl_dr: `This is a bank loan agreement for an amount of [LOAN_AMOUNT] with an interest rate of [INTEREST_RATE]%. The loan term is [LOAN_TERM] with monthly payments of approximately [MONTHLY_PAYMENT]. The loan is secured by [COLLATERAL].`,
        bullets: [
          "Loan amount: [LOAN_AMOUNT]",
          "Interest rate: [INTEREST_RATE]%",
          "Loan term: [LOAN_TERM]",
          "Monthly payment: [MONTHLY_PAYMENT]"
        ],
        fullText: `BANK LOAN AGREEMENT

This Loan Agreement is between [BANK_NAME] (Lender) and [BORROWER_NAME] (Borrower) for the amount of [LOAN_AMOUNT].

1. LOAN AMOUNT: [LOAN_AMOUNT]
2. INTEREST RATE: [INTEREST_RATE]% per annum
3. TERM: [LOAN_TERM]
4. PAYMENT: Monthly payment of approximately [MONTHLY_PAYMENT]
5. COLLATERAL: [COLLATERAL]
6. DEFAULT: Terms for default and remedies

Borrower agrees to repay the loan according to the terms specified.`
      },
      clauses: [
        { type: "amount", content: "Loan amount of [LOAN_AMOUNT]" },
        { type: "interest", content: "Interest rate of [INTEREST_RATE]%" },
        { type: "term", content: "Loan term of [LOAN_TERM]" }
      ],
      pictogramJson: null,
      pictogramSvgUrl: "https://api.dicebear.com/7.x/icons/svg?seed=loan&backgroundColor=d1d4f9"
    },
    employment: {
      summary: {
        tl_dr: `This is an employment contract between [EMPLOYER_NAME] and [EMPLOYEE_NAME] for the position of [POSITION]. The employment begins on [START_DATE] with a salary of [SALARY]. Working hours are [HOURS] per week.`,
        bullets: [
          "Position: [POSITION]",
          "Start date: [START_DATE]",
          "Salary: [SALARY]",
          "Hours: [HOURS] per week"
        ],
        fullText: `EMPLOYMENT CONTRACT

This Employment Contract is between [EMPLOYER_NAME] (Employer) and [EMPLOYEE_NAME] (Employee) for the position of [POSITION].

1. POSITION: [POSITION]
2. START DATE: [START_DATE]
3. COMPENSATION: Annual salary of [SALARY]
4. HOURS: [HOURS] hours per week
5. BENEFITS: [BENEFITS_LIST]
6. TERMINATION: Notice requirements

Employee agrees to perform duties as assigned and adhere to company policies.`
      },
      clauses: [
        { type: "position", content: "Position of [POSITION]" },
        { type: "compensation", content: "Annual salary of [SALARY]" },
        { type: "hours", content: "[HOURS] hours per week" }
      ],
      pictogramJson: null,
      pictogramSvgUrl: "https://api.dicebear.com/7.x/icons/svg?seed=employment&backgroundColor=c0aede"
    },
    admission: {
      summary: {
        tl_dr: `This is an admission letter to [INSTITUTION_NAME] for the [PROGRAM_NAME] program beginning [START_DATE]. The applicant has been accepted pending completion of [REQUIREMENTS].`,
        bullets: [
          "Institution: [INSTITUTION_NAME]",
          "Program: [PROGRAM_NAME]",
          "Start date: [START_DATE]",
          "Requirements: [REQUIREMENTS]"
        ],
        fullText: `ADMISSION LETTER

Congratulations! You have been accepted to [INSTITUTION_NAME] for the [PROGRAM_NAME] program beginning [START_DATE].

1. ADMISSION: Conditional acceptance
2. START DATE: [START_DATE]
3. REQUIREMENTS: [REQUIREMENTS]
4. DOCUMENTS: Required documentation
5. FEES: Tuition and payment schedule

Please complete all requirements by [DEADLINE].`
      },
      clauses: [
        { type: "admission", content: "Conditional acceptance to [PROGRAM_NAME]" },
        { type: "requirements", content: "Pending completion of [REQUIREMENTS]" },
        { type: "date", content: "Program begins [START_DATE]" }
      ],
      pictogramJson: null,
      pictogramSvgUrl: "https://api.dicebear.com/7.x/icons/svg?seed=education&backgroundColor=ffd5dc"
    },
    funding: {
      summary: {
        tl_dr: `This is a funding agreement for [AMOUNT] to support [PROJECT_NAME]. The funds will be used for [PURPOSE] over [DURATION]. Reporting requirements include [REPORTING].`,
        bullets: [
          "Amount: [AMOUNT]",
          "Project: [PROJECT_NAME]",
          "Purpose: [PURPOSE]",
          "Duration: [DURATION]"
        ],
        fullText: `FUNDING AGREEMENT

This Funding Agreement is between [FUNDER_NAME] (Funder) and [RECIPIENT_NAME] (Recipient) for [AMOUNT].

1. AMOUNT: [AMOUNT]
2. PURPOSE: [PURPOSE]
3. DURATION: [DURATION]
4. REPORTING: [REPORTING]
5. DISBURSEMENT: Payment schedule
6. COMPLIANCE: Terms and conditions

Funds are provided for the specified purpose and duration.`
      },
      clauses: [
        { type: "amount", content: "Funding amount of [AMOUNT]" },
        { type: "purpose", content: "For [PURPOSE]" },
        { type: "duration", content: "Over [DURATION]" }
      ],
      pictogramJson: null,
      pictogramSvgUrl: "https://api.dicebear.com/7.x/icons/svg?seed=funding&backgroundColor=d1d4f9"
    },
    insurance: {
      summary: {
        tl_dr: `This is an insurance policy with coverage of [COVERAGE_AMOUNT] for [COVERAGE_TYPE]. The premium is [PREMIUM] paid [PAYMENT_FREQUENCY]. Policy number is [POLICY_NUMBER].`,
        bullets: [
          "Coverage: [COVERAGE_AMOUNT] for [COVERAGE_TYPE]",
          "Premium: [PREMIUM]",
          "Payment: [PAYMENT_FREQUENCY]",
          "Policy: [POLICY_NUMBER]"
        ],
        fullText: `INSURANCE POLICY

This Insurance Policy is issued by [INSURER_NAME] to [POLICYHOLDER_NAME].

1. COVERAGE: [COVERAGE_AMOUNT] for [COVERAGE_TYPE]
2. PREMIUM: [PREMIUM] paid [PAYMENT_FREQUENCY]
3. POLICY: [POLICY_NUMBER]
4. EFFECTIVE: [EFFECTIVE_DATE]
5. EXCLUSIONS: Limitations and exclusions
6. CLAIMS: Process for filing claims

Coverage is subject to terms and conditions.`
      },
      clauses: [
        { type: "coverage", content: "Coverage of [COVERAGE_AMOUNT] for [COVERAGE_TYPE]" },
        { type: "premium", content: "Premium of [PREMIUM]" },
        { type: "policy", content: "Policy number [POLICY_NUMBER]" }
      ],
      pictogramJson: null,
      pictogramSvgUrl: "https://api.dicebear.com/7.x/icons/svg?seed=insurance&backgroundColor=c0aede"
    },
    terms: {
      summary: {
        tl_dr: `These are the terms and conditions for using [SERVICE_NAME]. Key terms include [KEY_TERMS]. Users must agree to these terms before using the service.`,
        bullets: [
          "Service: [SERVICE_NAME]",
          "Key terms: [KEY_TERMS]",
          "Agreement: Required for use"
        ],
        fullText: `TERMS AND CONDITIONS

These Terms and Conditions govern the use of [SERVICE_NAME].

1. ACCEPTANCE: Agreement to terms
2. SERVICE: Description of [SERVICE_NAME]
3. USER RESPONSIBILITIES: Obligations
4. LIMITATIONS: Restrictions on use
5. TERMINATION: Conditions for termination
6. LIABILITY: Limitations of liability

Use of the service indicates acceptance of these terms.`
      },
      clauses: [
        { type: "acceptance", content: "Agreement to terms required" },
        { type: "service", content: "Use of [SERVICE_NAME]" },
        { type: "responsibilities", content: "User responsibilities outlined" }
      ],
      pictogramJson: null,
      pictogramSvgUrl: "https://api.dicebear.com/7.x/icons/svg?seed=terms&backgroundColor=ffd5dc"
    },
    other: {
      summary: {
        tl_dr: `This document has been processed and summarized. Key elements include [KEY_ELEMENTS]. Please review the full document for complete details.`,
        bullets: [
          "Document type: General",
          "Key elements: [KEY_ELEMENTS]",
          "Review: Full document recommended"
        ],
        fullText: `DOCUMENT SUMMARY

This document has been analyzed and summarized.

Key elements identified:
- [KEY_ELEMENTS]
- [ADDITIONAL_ELEMENTS]

Please review the complete document for all details and legal implications.`
      },
      clauses: [
        { type: "summary", content: "Document has been summarized" },
        { type: "elements", content: "Key elements: [KEY_ELEMENTS]" },
        { type: "review", content: "Full document review recommended" }
      ],
      pictogramJson: null,
      pictogramSvgUrl: "https://api.dicebear.com/7.x/icons/svg?seed=document&backgroundColor=d1d4f9"
    }
  };

  // Return the appropriate mock summary based on document type
  const summaryData = mockSummaries[docType] || mockSummaries.other;

  // Customize the summary with some document text context
  const customizedSummary = JSON.parse(JSON.stringify(summaryData));

  if (documentText && documentText.length > 50) {
    // Extract some context from the document text
    const context = documentText.substring(0, 100) + "...";
    customizedSummary.summary.tl_dr = customizedSummary.summary.tl_dr.replace(/\[.*?\]/g, () => {
      // Replace placeholders with some context from the document
      return context.substring(0, 20);
    });
  }

  return customizedSummary;
};

// OCR function - handles both images and PDFs
const performOCR = async (fileBuffer, language) => {
  console.log(`Performing OCR for language: ${language}`);

  try {
    // Check if this is a PDF file by examining the buffer
    const isPDF = fileBuffer.subarray(0, 5).toString() === '%PDF-';

    if (isPDF) {
      // For PDF files, extract text directly using pdf-parse
      const pdfParse = await import('pdf-parse');
      const pdfData = await pdfParse.default(fileBuffer);
      console.log('PDF text extraction successful');
      return {
        rawText: pdfData.text || 'No text found in PDF',
        languageDetected: language || 'en'
      };
    } else {
      // For image files, use Tesseract.js for OCR
      const Tesseract = await import('tesseract.js');

      // Save buffer temporarily for processing
      const fs = require('fs').promises;
      const path = require('path');
      const tempPath = path.join(__dirname, '..', 'temp', `temp_${Date.now()}.png`);
      
      await fs.writeFile(tempPath, fileBuffer);
      
      // Perform OCR
      const result = await Tesseract.default.recognize(
        tempPath,
        language || 'eng',
        { logger: m => console.log(m) }
      );
      
      // Clean up temporary file
      await fs.unlink(tempPath);
      
      console.log('Image OCR successful');
      return {
        rawText: result.data.text || 'No text found in image',
        languageDetected: language || 'en'
      };
    }
  } catch (error) {
    console.error('OCR processing failed:', error);
    
    // Return a fallback result
    return {
      rawText: "OCR processing failed. This is a fallback text extraction result. In a production environment, this would contain the actual text extracted from the document.",
      languageDetected: language || 'en'
    };
  }
};

module.exports = {
  performAISummarization,
  performOCR
};