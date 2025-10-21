import requests
import json

url = "https://discovery.tekoapis.com/api/v2/search-skus-v2"
headers = {
    "Content-Type": "application/json"
}

sku_list = []
page = 1
pageSize = 40
total = None

while True:
    payload = {
        "terminalId": 4,
        "page": page,
        "pageSize": pageSize,
        "slug": "/c/laptop",
        "filter": {},
        "isNeedFeaturedProducts": True,
        "returnFilterable": [],
        "sorting": {"sort": "SORT_BY_CREATED_AT", "order": "ORDER_BY_DESCENDING"}
    }
    response = requests.post(url, data=json.dumps(payload), headers=headers)
    if response.status_code == 200:
        data = response.json()
        data_data = data.get('data', {})
        if total is None:
            total = data_data.get('total', 0)
            print(f"DEBUG: Tổng số sản phẩm: {total}")
        products = data_data.get('products', [])
        print(f"DEBUG: Trang {page} - Số lượng products: {len(products)}")
        for idx, item in enumerate(products):
            print(f"DEBUG: Product {idx} keys: {list(item.keys())}")
            if isinstance(item, dict) and 'sku' in item:
                sku_list.append(item['sku'])
        if len(products) < pageSize:
            break
        if page * pageSize >= total:
            break
        page += 1
    else:
        print(f"Request failed with status code {response.status_code} at page {page}")
        break

# Lưu danh sách sku vào file JSON
with open('laptop_sku.json', 'w', encoding='utf-8') as f:
    json.dump(sku_list, f, ensure_ascii=False, indent=2)
print(f"Đã lưu {len(sku_list)} sku vào laptop_sku.json")
