import requests
import json
from concurrent.futures import ThreadPoolExecutor, as_completed
import os
try:
    from tqdm import tqdm
    use_tqdm = True
except ImportError:
    use_tqdm = False

with open('laptop_sku.json', 'r', encoding='utf-8') as f:
    sku_list = json.load(f)

details_dir = 'laptop_details'
os.makedirs(details_dir, exist_ok=True)
existing_skus = set(fname.replace('.json', '') for fname in os.listdir(details_dir) if fname.endswith('.json'))

url_template = "https://discovery.tekoapis.com/api/v1/product?sku={sku}&location=&terminalCode=phongvu"
headers = {
    "Content-Type": "application/json"
}

skus_to_crawl = [sku for sku in sku_list if sku not in existing_skus]

from threading import Lock
write_lock = Lock()

def extract_fields(data):
    # Lấy các trường cần thiết từ JSON trả về
    product = data.get('result', {}).get('product', {})
    info = product.get('productInfo', {})
    prices = product.get('prices', [{}])[0] if product.get('prices') else {}
    return {
        'sku': info.get('sku'),
        'name': info.get('name'),
        'displayName': info.get('displayName'),
        'imageUrl': info.get('imageUrl'),
        'images': info.get('images', []),
        'brand': info.get('brand', {}),
        'categories': info.get('categories', []),
        'shortDescription': info.get('shortDescription'),
        'description': product.get('productDetail', {}).get('description'),
        'highlight': info.get('highlight'),
        'prices': prices,
        'promotions': product.get('promotions', []),
        'attributeGroups': product.get('attributeGroups', []),
        'attributes': info.get('attributes', []),
        'warranty': info.get('warranty', {}),
        'status': product.get('status', {}),
        'seller': info.get('seller', {}),
        'provider': info.get('provider', {}),
        'slug': info.get('slug'),
        'canonical': info.get('canonical'),
    }

def fetch_product(sku):
    url = url_template.format(sku=sku)
    out_path = os.path.join(details_dir, f"{sku}.json")
    # Đảm bảo không bị ghi trùng file khi chạy đa luồng
    if os.path.exists(out_path):
        return None
    try:
        response = requests.get(url, headers=headers, timeout=10)
        if response.status_code == 200:
            data = response.json()
            filtered = extract_fields(data)
            # Ghi file với lock để tránh trùng khi đa luồng
            with write_lock:
                if not os.path.exists(out_path):
                    with open(out_path, 'w', encoding='utf-8') as f:
                        json.dump(filtered, f, ensure_ascii=False, indent=2)
            return None
        else:
            return f"Lỗi khi lấy sku: {sku} - status code: {response.status_code}"
    except Exception as e:
        return f"Lỗi khi lấy sku: {sku} - {e}"

batch_size = 30

# Tối ưu: tăng batch_size và max_workers, dùng tqdm nếu có
batch_size = 100
max_workers = 100
errors = []
def batch_list(lst, batch_size):
    for i in range(0, len(lst), batch_size):
        yield lst[i:i+batch_size]

for batch in batch_list(skus_to_crawl, batch_size):
    if use_tqdm:
        bar = tqdm(total=len(batch), desc="Đang cào batch")
    with ThreadPoolExecutor(max_workers=max_workers) as executor:
        future_to_sku = {executor.submit(fetch_product, sku): sku for sku in batch}
        for future in as_completed(future_to_sku):
            err = future.result()
            if err:
                errors.append(err)
            if use_tqdm:
                bar.update(1)
    if use_tqdm:
        bar.close()

# Thông báo tổng số file đã lưu
print(f"Đã lưu thông tin cho {len(skus_to_crawl)} sản phẩm mới vào thư mục {details_dir}")
if errors:
    print("\nCác lỗi gặp phải:")
    for err in errors:
        print(err)
