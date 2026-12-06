// Traductions du site (clé = texte français). Langues : en, es, ar. Une clé absente retombe sur le français.
export const LANGS = ['fr', 'en', 'es', 'ar'];
export const LANG_LABEL = { fr: 'Français', en: 'English', es: 'Español', ar: 'العربية' };
export const LOCALE = { fr: 'fr_FR', en: 'en_GB', es: 'es_ES', ar: 'ar_MA' };

const E = {}, S = {}, A = {};
const add = (fr, en, es, ar) => { E[fr] = en; S[fr] = es; A[fr] = ar; };

// ---- Interface
add('Boutique', 'Shop', 'Tienda', 'المتجر');
add('Contact', 'Contact', 'Contacto', 'اتصل بنا');
add('accueil', 'home', 'inicio', 'الرئيسية');
add('Artisanat marocain fait main : théières, tajines, céramiques, tapis et textiles.', 'Handmade Moroccan crafts: teapots, tagines, ceramics, rugs and textiles.', 'Artesanía marroquí hecha a mano: teteras, tajines, cerámica, alfombras y textiles.', 'حِرف مغربية يدوية: أباريق شاي وطواجن وخزف وزرابي ومنسوجات.');
add('Informations', 'Information', 'Información', 'معلومات');
add('Livraison et retours', 'Delivery and returns', 'Envío y devoluciones', 'التوصيل والإرجاع');
add('Conditions de vente', 'Terms of sale', 'Condiciones de venta', 'شروط البيع');
add('Mentions légales', 'Legal notice', 'Aviso legal', 'الإشعار القانوني');
add('Confidentialité', 'Privacy', 'Privacidad', 'الخصوصية');
add('Paiement sécurisé', 'Secure payment', 'Pago seguro', 'دفع آمن');
add('Langue', 'Language', 'Idioma', 'اللغة');
add('Thé & théières', 'Tea & teapots', 'Té y teteras', 'الشاي وأباريقه');
add('Assiettes', 'Plates', 'Platos', 'صحون');
add('Tajines', 'Tagines', 'Tajines', 'طواجن');
add('Foulards & sacs', 'Scarves & bags', 'Pañuelos y bolsos', 'أوشحة وحقائب');
add('Tapis', 'Rugs', 'Alfombras', 'زرابي');
add('Artisanat marocain fait main', 'Handmade Moroccan crafts', 'Artesanía marroquí hecha a mano', 'حِرف مغربية يدوية الصنع');
add('Le Maroc,', 'Morocco,', 'Marruecos,', 'المغرب،');
add('sur votre table.', 'on your table.', 'en tu mesa.', 'على مائدتكم.');
add('Théières, tajines, céramiques, tapis berbères et textiles : des pièces artisanales choisies une à une pour apporter la chaleur du souk chez vous.', 'Teapots, tagines, ceramics, Berber rugs and textiles: handcrafted pieces chosen one by one to bring the warmth of the souk to your home.', 'Teteras, tajines, cerámica, alfombras bereberes y textiles: piezas artesanales elegidas una a una para llevar la calidez del zoco a tu casa.', 'أباريق شاي وطواجن وخزف وزرابي أمازيغية ومنسوجات: قطع يدوية مختارة بعناية لتجلب دفء السوق إلى بيتكم.');
add('Découvrir la boutique', 'Browse the shop', 'Ver la tienda', 'اكتشفوا المتجر');
add('Fait main au Maroc', 'Handmade in Morocco', 'Hecho a mano en Marruecos', 'صنع يدوي في المغرب');
add('Des pièces artisanales, jamais deux tout à fait identiques.', 'Handcrafted pieces, no two exactly alike.', 'Piezas artesanales, nunca dos exactamente iguales.', 'قطع يدوية، لا تتطابق قطعتان تمامًا.');
add('Paiement par PayPal', 'Pay with PayPal', 'Pago con PayPal', 'الدفع عبر باي بال');
add('Par PayPal ou carte bancaire. Nous ne voyons jamais vos données bancaires.', 'By PayPal or bank card. We never see your card details.', 'Con PayPal o tarjeta bancaria. Nunca vemos tus datos bancarios.', 'عبر باي بال أو البطاقة البنكية. لا نطّلع أبدًا على بياناتكم البنكية.');
add('Une question ?', 'A question?', '¿Una pregunta?', 'عندكم سؤال؟');
add('Écrivez-nous, nous répondons personnellement.', 'Write to us, we reply personally.', 'Escríbenos, respondemos personalmente.', 'راسلونا، نجيب بأنفسنا.');
add('La boutique', 'The shop', 'La tienda', 'المتجر');
add('Catégories', 'Categories', 'Categorías', 'الفئات');
add('Tout', 'All', 'Todo', 'الكل');
add('Notre histoire', 'Our story', 'Nuestra historia', 'قصتنا');
add('fait découvrir l\'artisanat marocain fait main. Nos pièces viennent de plusieurs régions du Maroc : la poterie et les verres en argile de Safi, les tapis de laine tissés à Khémisset, les foulards d\'Oujda, ainsi que des théières, des plateaux et des verres à thé traditionnels.', 'brings you handmade Moroccan crafts. Our pieces come from several regions of Morocco: pottery and clay glasses from Safi, woven wool rugs from Khémisset, scarves from Oujda, as well as traditional teapots, trays and tea glasses.', 'te acerca la artesanía marroquí hecha a mano. Nuestras piezas vienen de varias regiones de Marruecos: la cerámica y los vasos de arcilla de Safi, las alfombras de lana tejidas en Khémisset, los pañuelos de Uchda, además de teteras, bandejas y vasos de té tradicionales.', 'يقدّم لكم الحِرف المغربية اليدوية. قطعنا من عدة مناطق بالمغرب: الفخار وكؤوس الطين من آسفي، والزرابي الصوفية المنسوجة في الخميسات، والأوشحة من وجدة، إضافة إلى أباريق الشاي والصواني وكؤوس الشاي التقليدية.');
add('Chaque objet est fabriqué à la main, ce qui le rend unique : de légères différences de forme, de couleur ou de motif sont la marque d\'un travail artisanal. Une question sur une pièce ou sur sa taille ? Écrivez-nous, nous vous répondons personnellement.', 'Every item is made by hand, which makes it unique: slight differences in shape, colour or pattern are the mark of craftsmanship. A question about a piece or its size? Write to us, we reply personally.', 'Cada objeto está hecho a mano, lo que lo hace único: pequeñas diferencias de forma, color o motivo son la marca del trabajo artesanal. ¿Una duda sobre una pieza o su tamaño? Escríbenos, te respondemos personalmente.', 'كل قطعة مصنوعة يدويًا، ما يجعلها فريدة: فالاختلافات الطفيفة في الشكل أو اللون أو النقش هي بصمة العمل الحرفي. هل لديكم سؤال عن قطعة أو مقاسها؟ راسلونا ونجيبكم بأنفسنا.');
add('Avis de nos clients', 'Customer reviews', 'Opiniones de nuestros clientes', 'آراء زبنائنا');
add('Tous les avis reçus sur notre boutique Etsy, sans tri.', 'All the reviews received on our Etsy shop, unfiltered.', 'Todas las opiniones recibidas en nuestra tienda de Etsy, sin filtrar.', 'جميع الآراء الواردة على متجرنا في إتسي، دون انتقاء.');
add('Client Apple', 'Apple customer', 'Cliente de Apple', 'زبون آبل');
add('Fil d\'Ariane', 'Breadcrumb', 'Ruta de navegación', 'مسار التنقل');
add('Plus que {n}', 'Only {n} left', 'Solo quedan {n}', 'بقي {n} فقط');
add('Plus que {n} en stock.', 'Only {n} left in stock.', 'Solo quedan {n} en stock.', 'بقي {n} فقط في المخزون.');
add('À partir de', 'From', 'Desde', 'ابتداءً من');
add('livraison incluse', 'delivery included', 'envío incluido', 'التوصيل مشمول');
add('Modèle', 'Model', 'Modelo', 'الطراز');
add('Livraison', 'Delivery', 'Envío', 'التوصيل');
add('Nom et prénom', 'Full name', 'Nombre y apellidos', 'الاسم الكامل');
add('E-mail', 'Email', 'Correo electrónico', 'البريد الإلكتروني');
add('Téléphone', 'Phone', 'Teléfono', 'الهاتف');
add('Adresse (numéro et rue)', 'Address (number and street)', 'Dirección (número y calle)', 'العنوان (الرقم والشارع)');
add('Code postal', 'Postcode', 'Código postal', 'الرمز البريدي');
add('Ville', 'City', 'Ciudad', 'المدينة');
add('France', 'France', 'Francia', 'فرنسا');
add('Maroc', 'Morocco', 'Marruecos', 'المغرب');
add('Payer avec PayPal', 'Pay with PayPal', 'Pagar con PayPal', 'الدفع عبر باي بال');
add('Acheter', 'Buy', 'Comprar', 'اشترِ');
add('Envoi…', 'Sending…', 'Enviando…', 'جارٍ الإرسال…');
add('Paiement sécurisé par Stripe. Adresse de livraison saisie au paiement.', 'Secure payment by Stripe. Delivery address entered at checkout.', 'Pago seguro con Stripe. La dirección de envío se introduce al pagar.', 'دفع آمن عبر سترايب. يُدخل عنوان التوصيل عند الدفع.');
add('Paiement par PayPal ou carte bancaire. Votre adresse nous est transmise avant le paiement.', 'Pay by PayPal or bank card. Your address is sent to us before payment.', 'Pago con PayPal o tarjeta bancaria. Tu dirección se nos envía antes del pago.', 'الدفع عبر باي بال أو البطاقة البنكية. يصلنا عنوانكم قبل الدفع.');
add('Actuellement indisponible.', 'Currently unavailable.', 'No disponible por el momento.', 'غير متوفر حاليًا.');
add('Livraison offerte au Maroc et en France', 'Free delivery to Morocco and France', 'Envío gratuito a Marruecos y Francia', 'توصيل مجاني إلى المغرب وفرنسا');
add('Délai de livraison : 2 à 3 semaines', 'Delivery time: 2 to 3 weeks', 'Plazo de entrega: de 2 a 3 semanas', 'مدة التوصيل: من أسبوعين إلى 3 أسابيع');
add('Retours et conditions', 'Returns and conditions', 'Devoluciones y condiciones', 'الإرجاع والشروط');
add('Matière :', 'Material:', 'Material:', 'الخامة:');
add('Vous aimerez aussi', 'You may also like', 'También te puede gustar', 'قد يعجبكم أيضًا');
add('artisanat marocain', 'Moroccan craft', 'artesanía marroquí', 'حِرفة مغربية');
add('Tapis marocain berbère fait à la main', 'Handmade Moroccan Berber rug', 'Alfombra bereber marroquí hecha a mano', 'زربية أمازيغية مغربية يدوية');
add('Photo', 'Photo', 'Foto', 'صورة');
add('Votre adresse n\'a pas pu être envoyée. Écrivez-nous à', 'Your address could not be sent. Please write to us at', 'No se pudo enviar tu dirección. Escríbenos a', 'تعذّر إرسال عنوانكم. راسلونا على');
add('Cette page juridique est disponible en français. La version française est la seule version contractuelle.', 'This legal page is available in French. The French version is the only binding version.', 'Esta página legal está disponible en francés. La versión francesa es la única versión contractual.', 'هذه الصفحة القانونية متوفرة بالفرنسية. النسخة الفرنسية هي النسخة التعاقدية الوحيدة.');
add('Boutique d\'artisanat marocain fait main : théières, verres à thé, tajines, assiettes en céramique, tapis berbères, foulards et sacs. Paiement sécurisé.', 'Handmade Moroccan crafts: teapots, tea glasses, tagines, ceramic plates, Berber rugs, scarves and bags. Secure payment.', 'Tienda de artesanía marroquí hecha a mano: teteras, vasos de té, tajines, platos de cerámica, alfombras bereberes, pañuelos y bolsos. Pago seguro.', 'متجر حِرف مغربية يدوية: أباريق شاي وكؤوس شاي وطواجن وصحون خزفية وزرابي أمازيغية وأوشحة وحقائب. دفع آمن.');
add('Artisanat marocain fait main : théières, tajines, céramiques, tapis', 'Handmade Moroccan crafts: teapots, tagines, ceramics, rugs', 'Artesanía marroquí hecha a mano: teteras, tajines, cerámica, alfombras', 'حِرف مغربية يدوية: أباريق شاي وطواجن وخزف وزرابي');

// ---- Pages Contact / Livraison
add('Contactez {name} pour une question sur un produit ou une commande.', 'Contact {name} with a question about a product or an order.', 'Contacta con {name} para cualquier duda sobre un producto o un pedido.', 'تواصلوا مع {name} لأي سؤال حول منتج أو طلب.');
add('Une question sur un produit, une commande ou une livraison ? Écrivez-nous, nous répondons personnellement.', 'A question about a product, an order or a delivery? Write to us, we reply personally.', '¿Una duda sobre un producto, un pedido o un envío? Escríbenos, respondemos personalmente.', 'هل لديكم سؤال عن منتج أو طلب أو توصيل؟ راسلونا ونجيبكم بأنفسنا.');
add('Pour une commande, indiquez le produit, la variante (taille, couleur…) et votre pays de livraison (Maroc ou France).', 'For an order, tell us the product, the variant (size, colour…) and your delivery country (Morocco or France).', 'Para un pedido, indícanos el producto, la variante (talla, color…) y tu país de entrega (Marruecos o Francia).', 'للطلب، حدّدوا المنتج والخيار (المقاس، اللون…) وبلد التوصيل (المغرب أو فرنسا).');
add('Livraison offerte au Maroc et en France, délais et conditions de retour de {name}.', 'Free delivery to Morocco and France, delivery times and return conditions at {name}.', 'Envío gratuito a Marruecos y Francia, plazos y condiciones de devolución de {name}.', 'توصيل مجاني إلى المغرب وفرنسا، مدد التوصيل وشروط الإرجاع لدى {name}.');
add('Pays livrés :', 'Countries we deliver to:', 'Países de entrega:', 'البلدان المشمولة بالتوصيل:');
add('Maroc et France.', 'Morocco and France.', 'Marruecos y Francia.', 'المغرب وفرنسا.');
add('Frais de livraison :', 'Delivery costs:', 'Gastos de envío:', 'تكاليف التوصيل:');
add('offerts. Ils sont inclus dans le prix affiché.', 'free. They are included in the displayed price.', 'gratuitos. Están incluidos en el precio indicado.', 'مجانية. وهي مشمولة في السعر المعروض.');
add('Délai :', 'Delivery time:', 'Plazo:', 'المدة:');
add('2 à 3 semaines à compter de la commande.', '2 to 3 weeks from the date of the order.', 'De 2 a 3 semanas desde el pedido.', 'من أسبوعين إلى 3 أسابيع ابتداءً من تاريخ الطلب.');
add('Un numéro de suivi vous est envoyé par e-mail dès l\'expédition, lorsque le transporteur en propose un.', 'A tracking number is sent to you by email as soon as the parcel ships, when the carrier provides one.', 'Te enviamos un número de seguimiento por correo en cuanto se expide el paquete, cuando el transportista lo ofrece.', 'نرسل إليكم رقم التتبع بالبريد الإلكتروني فور الشحن، متى وفّره الناقل.');
add('Droit de rétractation', 'Right of withdrawal', 'Derecho de desistimiento', 'حق التراجع');
add('Si vous résidez en France, vous disposez de {b}14 jours{/b} à compter de la réception de votre commande pour exercer votre droit de rétractation, sans avoir à vous justifier. Pour cela, écrivez-nous à {mail} en indiquant votre numéro de commande.', 'If you live in France, you have {b}14 days{/b} from receiving your order to withdraw, without having to give a reason. To do so, write to us at {mail} with your order number.', 'Si resides en Francia, dispones de {b}14 días{/b} desde la recepción del pedido para ejercer tu derecho de desistimiento, sin necesidad de justificarlo. Para ello, escríbenos a {mail} indicando tu número de pedido.', 'إذا كنتم مقيمين في فرنسا، فلكم {b}14 يومًا{/b} ابتداءً من استلام طلبكم للتراجع دون ذكر السبب. راسلونا على {mail} مع ذكر رقم الطلب.');
add('Si vous résidez au Maroc, les droits prévus par la loi n° 31-08 édictant des mesures de protection du consommateur s\'appliquent.', 'If you live in Morocco, the rights provided by Law No. 31-08 on consumer protection apply.', 'Si resides en Marruecos, se aplican los derechos previstos por la ley n.º 31-08 de protección del consumidor.', 'إذا كنتم مقيمين في المغرب، تُطبَّق الحقوق التي ينص عليها القانون رقم 31-08 المتعلق بتدابير حماية المستهلك.');
add('Retours', 'Returns', 'Devoluciones', 'الإرجاع');
add('Le produit doit nous être retourné dans les 14 jours suivant votre demande, dans son état d\'origine et bien emballé. {b}Les frais de retour sont à la charge de l\'acheteur{/b}. Le remboursement du prix du produit est effectué dans les 14 jours suivant la réception du retour, par le même moyen de paiement.', 'The product must be returned within 14 days of your request, in its original condition and well packed. {b}Return shipping costs are paid by the buyer{/b}. The price of the product is refunded within 14 days of receiving the return, using the same payment method.', 'El producto debe devolverse en los 14 días siguientes a tu solicitud, en su estado original y bien embalado. {b}Los gastos de devolución corren a cargo del comprador{/b}. El reembolso del precio del producto se efectúa en los 14 días siguientes a la recepción de la devolución, por el mismo medio de pago.', 'يجب إرجاع المنتج خلال 14 يومًا من طلبكم، بحالته الأصلية ومغلَّفًا جيدًا. {b}تكاليف الإرجاع على عاتق المشتري{/b}. يُسترد ثمن المنتج خلال 14 يومًا من استلام المرتجع، بنفس وسيلة الدفع.');
add('Produit abîmé ou non conforme', 'Damaged or non-conforming product', 'Producto dañado o no conforme', 'منتج تالف أو غير مطابق');
add('Si votre colis arrive endommagé ou ne correspond pas à votre commande, contactez-nous avec une photo dans les 48 h suivant la réception. Dans ce cas, les frais de retour sont à notre charge, et nous vous proposons un échange ou un remboursement.', 'If your parcel arrives damaged or does not match your order, contact us with a photo within 48 hours of receiving it. In that case, return shipping is at our expense, and we offer an exchange or a refund.', 'Si tu paquete llega dañado o no corresponde a tu pedido, contáctanos con una foto en las 48 h siguientes a la recepción. En ese caso, los gastos de devolución corren a nuestro cargo y te ofrecemos un cambio o un reembolso.', 'إذا وصلكم الطرد تالفًا أو غير مطابق لطلبكم، تواصلوا معنا مع صورة خلال 48 ساعة من الاستلام. في هذه الحالة تكاليف الإرجاع علينا، ونقترح عليكم الاستبدال أو الاسترجاع.');
add('Pièces artisanales', 'Handmade pieces', 'Piezas artesanales', 'قطع حِرفية');
add('Chaque pièce étant faite à la main, de légères variations de forme, de couleur ou de motif par rapport aux photos sont normales : elles font le charme de l\'artisanat.', 'Since each piece is handmade, slight variations in shape, colour or pattern compared with the photos are normal: they are part of the charm of craftsmanship.', 'Como cada pieza está hecha a mano, son normales ligeras variaciones de forma, color o motivo respecto a las fotos: forman parte del encanto de la artesanía.', 'بما أن كل قطعة مصنوعة يدويًا، فمن الطبيعي وجود فروق طفيفة في الشكل أو اللون أو النقش عن الصور، وهي من سحر الحِرفة.');
add('Conditions générales de vente', 'Terms and conditions of sale', 'Condiciones generales de venta', 'الشروط العامة للبيع');
add('Politique de confidentialité', 'Privacy policy', 'Política de privacidad', 'سياسة الخصوصية');

// ---- Variantes, modèles, matières
const V = [
  ['Couleur', 'Colour', 'Color', 'اللون'], ['Taille', 'Size', 'Talla', 'المقاس'], ['Nombre de verres', 'Number of glasses', 'Número de vasos', 'عدد الكؤوس'],
  ['Beige', 'Beige', 'Beige', 'بيج'], ['Blanc', 'White', 'Blanco', 'أبيض'], ['Bleu', 'Blue', 'Azul', 'أزرق'], ['Vert', 'Green', 'Verde', 'أخضر'],
  ['Turquoise', 'Turquoise', 'Turquesa', 'تركوازي'], ['Rose', 'Pink', 'Rosa', 'وردي'], ['Bleu Marine', 'Navy blue', 'Azul marino', 'أزرق بحري'], ['Bordeaux', 'Burgundy', 'Burdeos', 'عنابي'],
  ['Vert émeraude', 'Emerald green', 'Verde esmeralda', 'أخضر زمردي'], ['Rouge', 'Red', 'Rojo', 'أحمر'], ['Blanc avec motif', 'White with pattern', 'Blanco con motivo', 'أبيض بنقش'],
  ['30 cm de diamètre', '30 cm diameter', '30 cm de diámetro', 'قطر 30 سم'], ['15 cm de diamètre', '15 cm diameter', '15 cm de diámetro', 'قطر 15 سم'], ['Moyen', 'Medium', 'Mediano', 'متوسط'], ['Grand', 'Large', 'Grande', 'كبير'],
  ['3 verres', '3 glasses', '3 vasos', '3 كؤوس'], ['6 verres', '6 glasses', '6 vasos', '6 كؤوس'], ['12 verres', '12 glasses', '12 vasos', '12 كأسًا'],
  ['Bijoux Berbères', 'Berber Jewels', 'Joyas bereberes', 'حُليّ أمازيغية'], ['Rayures Sahariennes', 'Saharan Stripes', 'Rayas saharianas', 'خطوط صحراوية'], ['Motifs Nomades', 'Nomad Patterns', 'Motivos nómadas', 'نقوش بدوية'], ['Tribal Élégance', 'Tribal Elegance', 'Elegancia tribal', 'أناقة قبلية'], ['Ethnique Modernité', 'Ethnic Modernity', 'Modernidad étnica', 'حداثة إثنية'],
  ['Blanc et bleu', 'White and blue', 'Blanco y azul', 'أبيض وأزرق'], ['Décorée', 'Decorated', 'Decorada', 'مزخرفة'], ['Émaillée unie', 'Plain enamelled', 'Esmaltada lisa', 'مطلية سادة'],
  ['Marocaine', 'Moroccan', 'Marroquí', 'مغربية'], ['Berbère', 'Berber', 'Bereber', 'أمازيغية'], ['Taous', 'Taous', 'Taous', 'طاووس'], ['Céramique orientale', 'Oriental ceramic', 'Cerámica oriental', 'خزف شرقي'],
  ['Petit tajine bleu', 'Small blue tagine', 'Tajín pequeño azul', 'طاجين صغير أزرق'], ['Mini tajine', 'Mini tagine', 'Mini tajín', 'طاجين مصغّر'],
  ['Doré', 'Gold', 'Dorado', 'ذهبي'], ['Oriental', 'Oriental', 'Oriental', 'شرقي'], ['Tasse', 'Cup', 'Taza', 'فنجان'], ['Verre à boire', 'Drinking glass', 'Vaso', 'كأس للشرب'],
  ['Laiton', 'Brass', 'Latón', 'نحاس أصفر'], ['Acier inoxydable', 'Stainless steel', 'Acero inoxidable', 'فولاذ لا يصدأ'], ['Cuivre', 'Copper', 'Cobre', 'نحاس أحمر'],
  ['Céramique', 'Ceramic', 'Cerámica', 'خزف'], ['argile', 'Clay', 'Arcilla', 'طين'], ['Soie', 'Silk', 'Seda', 'حرير'], ['Satin', 'Satin', 'Satén', 'ساتان'], ['Métal', 'Metal', 'Metal', 'معدن'], ['Verre', 'Glass', 'Vidrio', 'زجاج'], ['Inox', 'Stainless steel', 'Acero inoxidable', 'إنوكس'],
];
V.forEach((r) => add(...r));

// ---- Produits : titres
const T = [
  ['Théière orientale en métal émaillé', 'Oriental enamelled metal teapot', 'Tetera oriental de metal esmaltado', 'إبريق شاي شرقي من المعدن المطلي'],
  ['Assiette marocaine en argile', 'Moroccan clay plate', 'Plato marroquí de arcilla', 'صحن مغربي من الطين'],
  ['Petit tajine marocain', 'Small Moroccan tagine', 'Tajín marroquí pequeño', 'طاجين مغربي صغير'],
  ['Verres à thé artisanaux', 'Handmade tea glasses', 'Vasos de té artesanales', 'كؤوس شاي حِرفية'],
  ['Verre en argile de Safi', 'Safi clay glass', 'Vaso de arcilla de Safi', 'كأس من طين آسفي'],
  ['Foulard berbère traditionnel', 'Traditional Berber scarf', 'Pañuelo bereber tradicional', 'وشاح أمازيغي تقليدي'],
  ['Sac caba Artisanal', 'Handmade cabas tote bag', 'Bolso cabás artesanal', 'حقيبة قفة يدوية'],
  ['Plateau à thé oriental', 'Oriental tea tray', 'Bandeja de té oriental', 'صينية شاي شرقية'],
  ['Tajine Marocain en Inox', 'Stainless steel Moroccan tagine', 'Tajín marroquí de acero inoxidable', 'طاجين مغربي من الإنوكس'],
  ['Tapis marocain berbère fait à la main - personnalisé', 'Handmade Moroccan Berber rug – customisable', 'Alfombra bereber marroquí hecha a mano – personalizable', 'زربية أمازيغية مغربية يدوية – قابلة للتخصيص'],
];
T.forEach((r) => add(...r));

// ---- Descriptions (ligne par ligne)
const D = [
  ['Théière unique fabriquée à la main par des artisans locaux. Son design élégant en fait un objet décoratif et pratique pour préparer et servir du thé à la menthe.', 'Unique teapot handmade by local artisans. Its elegant design makes it both a decorative and practical piece for preparing and serving mint tea.', 'Tetera única fabricada a mano por artesanos locales. Su diseño elegante la convierte en un objeto decorativo y práctico para preparar y servir té a la menta.', 'إبريق شاي فريد صنعه حرفيون محليون يدويًا. تصميمه الأنيق يجعله قطعة للزينة وعملية لتحضير وتقديم الشاي بالنعناع.'],
  ['Théière unique de couleurs blanche-bleu, fabriquée à la main par des artisans locaux. Son design élégant en argile en fait un objet décoratif et pratique pour préparer et servir du thé à la menthe. C\'est un choix idéal pour les collectionneurs d\'art et les amateurs de la culture marocaine, offrant une expérience authentique du thé marocain à la menthe.', 'Unique white and blue teapot, handmade by local artisans. Its elegant design makes it both a decorative and practical piece for preparing and serving mint tea. An ideal choice for art collectors and lovers of Moroccan culture, offering an authentic Moroccan mint tea experience.', 'Tetera única en blanco y azul, fabricada a mano por artesanos locales. Su diseño elegante la convierte en un objeto decorativo y práctico para preparar y servir té a la menta. Una elección ideal para coleccionistas de arte y amantes de la cultura marroquí, que ofrece una experiencia auténtica del té marroquí a la menta.', 'إبريق شاي فريد بالأبيض والأزرق صنعه حرفيون محليون يدويًا. تصميمه الأنيق يجعله قطعة للزينة وعملية لتحضير وتقديم الشاي بالنعناع. خيار مثالي لهواة جمع التحف ومحبي الثقافة المغربية، ويمنح تجربة أصيلة للشاي المغربي بالنعناع.'],
  ['Cette assiette orientale, fabriquée à la main au Maroc, allie élégance et tradition avec ses motifs authentiques et ses finitions soignées. Idéale pour servir des plats emblématiques comme le couscous ou les tajines, elle apporte une touche d\'exotisme et de raffinement à votre table.', 'This oriental plate, handmade in Morocco, combines elegance and tradition with authentic patterns and careful finishing. Ideal for serving iconic dishes such as couscous or tagines, it adds a touch of exoticism and refinement to your table.', 'Este plato oriental, hecho a mano en Marruecos, une elegancia y tradición con sus motivos auténticos y sus acabados cuidados. Ideal para servir platos emblemáticos como el cuscús o los tajines, aporta un toque de exotismo y refinamiento a tu mesa.', 'هذا الصحن الشرقي المصنوع يدويًا في المغرب يجمع بين الأناقة والتقاليد بنقوشه الأصيلة ولمساته المتقنة. مثالي لتقديم أطباق مشهورة كالكسكس والطواجن، ويضفي على مائدتكم لمسة من الغرابة والرقي.'],
  ['Conçue avec des matériaux de qualité, elle est parfaite pour vos repas conviviaux et festifs.', 'Made from quality materials, it is perfect for friendly gatherings and festive meals.', 'Fabricado con materiales de calidad, es perfecto para tus comidas entre amigos y celebraciones.', 'مصنوعة من مواد عالية الجودة، وهي مثالية لوجباتكم العائلية والاحتفالية.'],
  ['Assiette berbère . Fabriquée au Maroc', 'Berber plate. Made in Morocco.', 'Plato bereber. Fabricado en Marruecos.', 'صحن أمازيغي. صُنع في المغرب.'],
  ['Petit Tajine fabriqué au Maroc', 'Small tagine made in Morocco.', 'Tajín pequeño fabricado en Marruecos.', 'طاجين صغير صُنع في المغرب.'],
  ['Assiette marocaine Taous. Fabriquée au Maroc', 'Moroccan Taous plate. Made in Morocco.', 'Plato marroquí Taous. Fabricado en Marruecos.', 'صحن مغربي «طاووس». صُنع في المغرب.'],
  ['Magnifique foulard berbère, un véritable chef-d\'œuvre de l\'artisanat marocain.', 'A magnificent Berber scarf, a true masterpiece of Moroccan craftsmanship.', 'Magnífico pañuelo bereber, una auténtica obra maestra de la artesanía marroquí.', 'وشاح أمازيغي رائع، تحفة حقيقية من الصناعة التقليدية المغربية.'],
  ['Orné de motifs floraux vibrants et tissé avec soin, il apportera une touche d\'élégance à votre tenue.', 'Adorned with vibrant floral patterns and carefully woven, it will add a touch of elegance to your outfit.', 'Adornado con vivos motivos florales y tejido con esmero, aportará un toque de elegancia a tu look.', 'مزيّن بنقوش زهرية نابضة بالحياة ومنسوج بعناية، سيمنح إطلالتكم لمسة من الأناقة.'],
  ['Origine : Fait main au Maroc à Oujda.', 'Origin: Handmade in Oujda, Morocco.', 'Origen: Hecho a mano en Uchda, Marruecos.', 'المنشأ: صنع يدوي بوجدة، المغرب.'],
  ['Apportez une touche d\'élégance et de tradition à votre quotidien avec nos magnifiques tote bags artisanaux inspirés de l\'Orient. Chaque sac est conçu avec soin pour refléter la richesse des motifs et des couleurs traditionnels.', 'Bring a touch of elegance and tradition to your everyday life with our beautiful handmade tote bags inspired by the Orient. Each bag is carefully made to reflect the richness of traditional patterns and colours.', 'Aporta un toque de elegancia y tradición a tu día a día con nuestros preciosos bolsos de tela artesanales inspirados en Oriente. Cada bolso está confeccionado con esmero para reflejar la riqueza de los motivos y colores tradicionales.', 'امنحوا يومياتكم لمسة من الأناقة والتقاليد مع حقائبنا اليدوية الجميلة المستوحاة من الشرق. كل حقيبة مصنوعة بعناية لتعكس ثراء النقوش والألوان التقليدية.'],
  ['Caractéristiques principales :', 'Main features:', 'Características principales:', 'أهم المميزات:'],
  ['Dimensions : 50 cm (longueur) x 40 cm (hauteur) x 15 cm (profondeur)', 'Dimensions: 50 cm (length) x 40 cm (height) x 15 cm (depth)', 'Dimensiones: 50 cm (largo) x 40 cm (alto) x 15 cm (fondo)', 'الأبعاد: 50 سم (الطول) × 40 سم (الارتفاع) × 15 سم (العمق)'],
  ['Design unique : Motifs orientaux authentiques qui attirent les regards.', 'Unique design: Authentic oriental patterns that catch the eye.', 'Diseño único: Motivos orientales auténticos que atraen las miradas.', 'تصميم فريد: نقوش شرقية أصيلة تلفت الأنظار.'],
  ['Qualité supérieure : Fabriqués à partir de matériaux résistants et durables, parfaits pour une utilisation quotidienne.', 'Superior quality: Made from sturdy, durable materials, perfect for everyday use.', 'Calidad superior: Fabricados con materiales resistentes y duraderos, perfectos para el uso diario.', 'جودة عالية: مصنوعة من مواد متينة ودائمة، مثالية للاستعمال اليومي.'],
  ['Polyvalent : Idéal pour le shopping, les sorties, ou même comme sac de plage.', 'Versatile: Ideal for shopping, outings, or even as a beach bag.', 'Versátil: Ideal para ir de compras, salir o incluso como bolso de playa.', 'متعددة الاستعمالات: مثالية للتسوق والنزهات وحتى كحقيبة شاطئ.'],
  ['Fait main : Chaque pièce est conçue avec amour et attention aux détails.', 'Handmade: Each piece is made with love and attention to detail.', 'Hecho a mano: Cada pieza se elabora con cariño y atención al detalle.', 'صنع يدوي: كل قطعة مصنوعة بحب واهتمام بالتفاصيل.'],
  ['Taille pratique : Suffisamment spacieux pour transporter vos essentiels tout en restant léger et confortable.', 'Practical size: Spacious enough to carry your essentials while staying light and comfortable.', 'Tamaño práctico: Lo bastante amplio para llevar lo esencial, sin dejar de ser ligero y cómodo.', 'مقاس عملي: واسعة بما يكفي لحمل أغراضكم الأساسية مع بقائها خفيفة ومريحة.'],
  ['Un cadeau parfait : Offrez ce sac à un être cher ou faites-vous plaisir ! Son esthétique intemporelle en fait un choix idéal pour un cadeau spécial, que ce soit pour un anniversaire, la fête des mères ou simplement pour montrer votre affection.', 'A perfect gift: Give this bag to a loved one or treat yourself! Its timeless look makes it an ideal choice for a special gift, whether for a birthday, Mother\'s Day or simply to show your affection.', 'Un regalo perfecto: ¡Regala este bolso a un ser querido o date un capricho! Su estética atemporal lo convierte en una opción ideal para un regalo especial, ya sea un cumpleaños, el Día de la Madre o simplemente para demostrar tu cariño.', 'هدية مثالية: أهدوا هذه الحقيبة لمن تحبون أو دلّلوا أنفسكم! مظهرها الخالد يجعلها خيارًا مثاليًا لهدية خاصة، في عيد ميلاد أو عيد الأم أو لمجرد التعبير عن المودة.'],
  ['Livraison rapide et emballage soigné pour garantir une expérience d\'achat exceptionnelle.', 'Fast delivery and careful packaging for an exceptional shopping experience.', 'Envío rápido y embalaje cuidado para garantizar una experiencia de compra excepcional.', 'توصيل سريع وتغليف متقن لتجربة شراء استثنائية.'],
  ['Ajoutez une touche artisanale et culturelle à votre garde-robe dès aujourd\'hui !', 'Add a handcrafted, cultural touch to your wardrobe today!', '¡Añade hoy mismo un toque artesanal y cultural a tu armario!', 'أضيفوا لمسة حِرفية وثقافية إلى خزانتكم اليوم!'],
  ['Découvrez l\'élégance intemporelle de notre Assiette Orientale en Céramique, un chef-d\'œuvre fait main inspiré des motifs traditionnels orientaux. Avec ses détails délicatement dorés et son design raffiné, elle est parfaite pour sublimer vos tables ou offrir un cadeau unique.', 'Discover the timeless elegance of our Oriental Ceramic Plate, a handmade masterpiece inspired by traditional oriental patterns. With its delicate gilded details and refined design, it is perfect for enhancing your table or as a unique gift.', 'Descubre la elegancia atemporal de nuestro Plato Oriental de Cerámica, una obra maestra hecha a mano e inspirada en los motivos orientales tradicionales. Con sus delicados detalles dorados y su diseño refinado, es perfecto para realzar tu mesa o como regalo único.', 'اكتشفوا الأناقة الخالدة لصحننا الشرقي الخزفي، تحفة يدوية مستوحاة من النقوش الشرقية التقليدية. بتفاصيله المذهّبة الدقيقة وتصميمه الراقي، هو مثالي لتزيين مائدتكم أو كهدية فريدة.'],
  ['D\'un diamètre de 24 cm, elle offre une taille idéale pour servir vos plats avec style et distinction. Fabriquée à partir de céramique de haute qualité, elle allie solidité et esthétique. Laissez-vous séduire par une pièce artisanale qui raconte une histoire à chaque regard.', 'With a diameter of 24 cm, it is an ideal size for serving your dishes with style and distinction. Made from high-quality ceramic, it combines sturdiness and beauty. Let yourself be charmed by a handcrafted piece that tells a story at every glance.', 'Con un diámetro de 24 cm, tiene el tamaño ideal para servir tus platos con estilo y distinción. Fabricado con cerámica de alta calidad, combina solidez y estética. Déjate seducir por una pieza artesanal que cuenta una historia en cada mirada.', 'بقطر 24 سم، حجمه مثالي لتقديم أطباقكم بأناقة وتميّز. مصنوع من خزف عالي الجودة يجمع بين المتانة والجمال. دعوا أنفسكم تنبهرون بقطعة حِرفية تحكي قصة مع كل نظرة.'],
  ['Verre unique, fabriquée à la main par des artisans locaux. Région de Safi, Maroc', 'Unique glass, handmade by local artisans. Safi region, Morocco.', 'Vaso único, hecho a mano por artesanos locales. Región de Safi, Marruecos.', 'كأس فريد صنعه حرفيون محليون يدويًا. منطقة آسفي، المغرب.'],
  ['Ce magnifique plateau marocain artisanal, conçu avec des finitions en métal gravé, est l\'accessoire idéal pour sublimer vos moments de dégustation de thé. Parfait pour présenter votre théière et vos verres avec élégance, il incarne l\'authenticité et le raffinement de l\'artisanat oriental.', 'This magnificent handmade Moroccan tray, finished with engraved metal, is the ideal accessory to elevate your tea moments. Perfect for presenting your teapot and glasses with elegance, it embodies the authenticity and refinement of oriental craftsmanship.', 'Esta magnífica bandeja marroquí artesanal, con acabados de metal grabado, es el accesorio ideal para realzar tus momentos de té. Perfecta para presentar tu tetera y tus vasos con elegancia, encarna la autenticidad y el refinamiento de la artesanía oriental.', 'هذه الصينية المغربية الرائعة المصنوعة يدويًا بلمسات من المعدن المنقوش هي الإكسسوار المثالي لإضفاء الرقي على لحظات الشاي. مثالية لتقديم الإبريق والكؤوس بأناقة، وتجسّد أصالة ورقي الصناعة التقليدية الشرقية.'],
  ['Ensemble de 3 verres à thé artisanale.', 'Set of 3 handmade tea glasses.', 'Juego de 3 vasos de té artesanales.', 'طقم من 3 كؤوس شاي حِرفية.'],
  ['Style vintage, verre de collection', 'Vintage style, collector\'s glass', 'Estilo vintage, vidrio de colección', 'طراز عتيق، زجاج للهواة والجامعين'],
  ['100% fabriqué au Maroc', '100% made in Morocco', '100 % fabricado en Marruecos', 'مصنوع بالكامل في المغرب'],
  ['Tajine simple et pratique fabriqué au Maroc', 'Simple, practical tagine made in Morocco.', 'Tajín sencillo y práctico fabricado en Marruecos.', 'طاجين بسيط وعملي صُنع في المغرب.'],
  ['Tapis fabriqué à la région Khémisset au Maroc. Artisanat du tissage de la laine. Les différents motifs et techniques utilisés rendent chaque création unique.', 'Rug made in the Khémisset region of Morocco. Wool weaving craft. The different patterns and techniques used make every creation unique.', 'Alfombra fabricada en la región de Khémisset, Marruecos. Artesanía de tejido de lana. Los distintos motivos y técnicas utilizados hacen única cada creación.', 'زربية صُنعت بمنطقة الخميسات بالمغرب. حِرفة نسج الصوف. تجعل النقوش والتقنيات المختلفة كل قطعة فريدة.'],
  ['Matière : 100% Laine', 'Material: 100% wool', 'Material: 100 % lana', 'الخامة: صوف 100%'],
  ['Longueur : 190cm', 'Length: 190 cm', 'Largo: 190 cm', 'الطول: 190 سم'],
  ['Largeur : 82cm', 'Width: 82 cm', 'Ancho: 82 cm', 'العرض: 82 سم'],
  ['Épaisseur : 5mm', 'Thickness: 5 mm', 'Grosor: 5 mm', 'السُّمك: 5 ملم'],
];
D.forEach((r) => add(...r));

export const DICT = { en: E, es: S, ar: A };
