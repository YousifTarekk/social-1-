import {BaseRepo} from "../../../lib/db/abstract.repo";
import {IPost, Post} from "../model/post.model";

class PostRepo extends BaseRepo<IPost>{
    constructor() {
        super(Post);
    }
}

export default new PostRepo();