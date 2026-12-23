<?php

namespace Modules\Exam\Services;

/**
 * Thang chấm Nói và Viết, tóm lược bằng tiếng Việt từ "Scoring Guide" trong sổ tay thí sinh
 * TOEIC Speaking & Writing của ETS. Khoá là mã phần thi, rồi tới mức điểm.
 */
class ToeicRubric
{
    private const BLANK = 'Không trả lời, không dùng tiếng Anh, hoặc không liên quan tới đề.';

    /** @var array<string, array<int, string>> */
    public const GUIDES = [
        'S1' => [
            3 => 'Phát âm rất dễ hiểu; nhấn, ngắt, lên xuống giọng hợp với bài. Chỉ có lỗi nhỏ.',
            2 => 'Nhìn chung dễ hiểu và hợp với bài, nhưng còn vài lỗi hoặc ảnh hưởng của tiếng mẹ đẻ.',
            1 => 'Chỉ đôi lúc nghe hiểu được; giọng nhấn, ngắt không hợp, ảnh hưởng rõ của tiếng mẹ đẻ.',
            0 => self::BLANK,
        ],
        'S2' => [
            3 => 'Tả được các nét chính của tranh. Nói nhìn chung dễ hiểu, từ và câu đủ để ý mạch lạc.',
            2 => 'Có liên quan tới tranh nhưng đôi chỗ khó hiểu; từ và câu còn hạn chế.',
            1 => 'Có thể liên quan tới tranh nhưng rất khó hiểu; từ và câu quá hạn chế.',
            0 => self::BLANK,
        ],
        'S3' => [
            3 => 'Trả lời đủ, đúng câu hỏi, hợp hoàn cảnh. Nghe dễ, từ và câu phù hợp.',
            2 => 'Trả lời được một phần, chưa đủ hoặc chưa thật hợp. Hầu hết vẫn hiểu được.',
            1 => 'Chưa trả lời được câu hỏi; khó hiểu, hoặc chỉ lặp lại đề.',
            0 => self::BLANK,
        ],
        'S4' => [
            3 => 'Trả lời đủ, đúng câu hỏi và đúng thông tin trong bảng. Nghe dễ, từ và câu phù hợp.',
            2 => 'Đúng một phần: thiếu ý, thông tin chưa chính xác hẳn, hoặc đọc nguyên văn bảng nên khó theo dõi.',
            1 => 'Chưa trả lời được câu hỏi; không đưa ra được thông tin cần thiết.',
            0 => self::BLANK,
        ],
        'S5' => [
            5 => 'Nêu rõ ý kiến, có lý do, chi tiết hoặc ví dụ liên kết chặt chẽ. Nói trôi chảy, ngữ pháp và từ vựng tốt, lỗi nhỏ.',
            4 => 'Nêu rõ ý kiến và có giải thích, nhưng chưa phát triển hết. Đôi chỗ phải cố nghe; câu chưa đa dạng.',
            3 => 'Có ý kiến và ít nhất một lý do, nhưng giải thích ít, lặp lại hoặc mơ hồ. Chủ yếu chỉ dùng được câu đơn giản.',
            2 => 'Có ý kiến đúng đề nhưng lý do thiếu, khó hiểu hoặc rời rạc. Nói ngắt quãng, ngừng lâu.',
            1 => 'Chỉ đọc lại đề, không nêu được ý kiến, hoặc chỉ nói vài từ rời rạc.',
            0 => self::BLANK,
        ],
        'W1' => [
            3 => 'MỘT câu không lỗi ngữ pháp, dùng đúng cả hai từ cho sẵn, khớp với tranh.',
            2 => 'Có lỗi ngữ pháp nhưng vẫn rõ nghĩa; có đủ hai từ (có thể ở hai câu hoặc sai dạng từ); khớp với tranh.',
            1 => 'Lỗi làm sai nghĩa, thiếu một hoặc cả hai từ, hoặc không khớp với tranh.',
            0 => 'Bỏ trống hoặc không viết bằng tiếng Anh.',
        ],
        'W2' => [
            4 => 'Làm đủ mọi yêu cầu bằng nhiều câu rõ ràng, có liên kết, giọng văn hợp người nhận. Chỉ vài lỗi lẻ.',
            3 => 'Gần như đủ, hụt một yêu cầu. Có liên kết ở vài chỗ; lỗi thấy được, tối đa một câu khó hiểu.',
            2 => 'Chỉ làm được một yêu cầu, hoặc làm dở hai ba yêu cầu. Thiếu liên kết; hơn một câu khó hiểu.',
            1 => 'Không làm được yêu cầu nào dù có nhắc tới nội dung thư. Lỗi nhiều, phần lớn khó hiểu.',
            0 => 'Chép lại đề, lạc đề, không viết bằng tiếng Anh hoặc bỏ trống.',
        ],
        'W3' => [
            5 => 'Đúng trọng tâm, bố cục tốt, giải thích và ví dụ đầy đủ, mạch lạc. Câu đa dạng, dùng từ tự nhiên, lỗi rất nhỏ.',
            4 => 'Đúng đề, bố cục và ví dụ khá đầy đủ nhưng có ý chưa kỹ, đôi chỗ lặp hoặc nối chưa rõ. Lỗi nhỏ không cản hiểu.',
            3 => 'Có giải thích, ví dụ nhưng phát triển vừa phải; đôi chỗ mối nối mờ. Câu và từ còn hẹp hoặc đôi lúc khó hiểu.',
            2 => 'Ý phát triển ít, bố cục yếu, ví dụ thiếu hoặc không hợp. Dùng từ sai rõ, nhiều lỗi câu.',
            1 => 'Rất rời rạc hoặc quá sơ sài, hầu như không có chi tiết. Lỗi câu nặng và dày.',
            0 => 'Chép lại đề, lạc đề, không viết bằng tiếng Anh hoặc bỏ trống.',
        ],
    ];
}
