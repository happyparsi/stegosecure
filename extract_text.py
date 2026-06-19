import xml.etree.ElementTree as ET
import sys

def extract_text_from_docx(docx_path):
    # Extract document.xml from docx
    import zipfile
    with zipfile.ZipFile(docx_path, 'r') as docx:
        xml_content = docx.read('word/document.xml')

    # Parse XML
    root = ET.fromstring(xml_content)

    # Define namespace
    ns = {'w': 'http://schemas.openxmlformats.org/wordprocessingml/2006/main'}

    # Find all text elements
    texts = []
    for elem in root.iter():
        if elem.tag.endswith('}t'):  # w:t tag
            if elem.text:
                texts.append(elem.text)

    return ' '.join(texts)

if __name__ == '__main__':
    if len(sys.argv) != 2:
        print("Usage: python extract_text.py <docx_file>")
        sys.exit(1)

    text = extract_text_from_docx(sys.argv[1])
    # Write to file instead of printing to avoid encoding issues
    with open('specification.txt', 'w', encoding='utf-8') as f:
        f.write(text)
    print("Text extracted to specification.txt")